use actix_web::{web, App, HttpServer, HttpResponse, Responder};
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::sync::{Arc, RwLock};
use std::time::{SystemTime, UNIX_EPOCH};
use tokio::time::{sleep, Duration};
use log::{info, warn, error};
use actix_cors::Cors;

// ─── Shared Types (mirror of Chain A) ────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChainATransaction {
    pub id: String,
    pub sender: String,
    pub receiver: String,
    pub amount: u128,
    pub message: String,
    pub timestamp: u64,
    pub hash: String,
    pub tx_type: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct ChainATransactionsResponse {
    pub count: usize,
    pub transactions: Vec<ChainATransaction>,
}

#[derive(Debug, Serialize)]
pub struct MintRequest {
    pub receiver: String,
    pub amount: u128,
    pub message: String,
    pub tx_hash: String,
}

// ─── Relay Status ─────────────────────────────────────────────────────────────

/// Status values the frontend polls for
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum RelayStatus {
    Pending,
    Relaying,
    Minted,
    Failed,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RelayedEvent {
    pub source_tx_hash: String,
    pub sender: String,
    pub receiver: String,
    pub amount: u128,
    pub message: String,
    pub relay_timestamp: u64,
    pub status: RelayStatus,
    /// The mint hash returned by Chain B on success
    pub tx_hash_b: Option<String>,
    pub error: Option<String>,
}

// ─── Bridge State ─────────────────────────────────────────────────────────────

pub struct BridgeState {
    /// Hashes that have already been successfully minted (or are being retried)
    pub processed_hashes: RwLock<HashSet<String>>,
    /// Full log of every relay attempt, keyed by source tx hash
    pub relay_events: RwLock<HashMap<String, RelayedEvent>>,
    pub total_relayed: RwLock<u64>,
    pub total_tokens_bridged: RwLock<u128>,
    pub chain_a_url: String,
    pub chain_b_url: String,
}

// ─── Relay Logic ─────────────────────────────────────────────────────────────

async fn relay_loop(client: reqwest::Client, state: Arc<BridgeState>) {
    let poll_interval = Duration::from_secs(2);
    info!(
        "🌉 Bridge relay loop started (polling every {}s)",
        poll_interval.as_secs()
    );

    loop {
        sleep(poll_interval).await;

        // ── 1. Poll Chain A for transactions ───────────────────────────────
        let result = client
            .get(&format!("{}/transactions", state.chain_a_url))
            .send()
            .await;

        let response = match result {
            Ok(r) => r,
            Err(e) => {
                warn!("🔴 Bridge: Could not reach Chain A: {}", e);
                continue;
            }
        };

        let data: ChainATransactionsResponse = match response.json().await {
            Ok(d) => d,
            Err(e) => {
                warn!("🔴 Bridge: Failed to parse Chain A response: {}", e);
                continue;
            }
        };

        // ── 2. Filter new LOCK transactions ────────────────────────────────
        let new_locks: Vec<ChainATransaction> = {
            let processed = state.processed_hashes.read().unwrap();
            data.transactions
                .into_iter()
                .filter(|tx| tx.tx_type == "lock" && !processed.contains(&tx.hash))
                .collect()
        };

        if new_locks.is_empty() {
            continue;
        }

        info!(
            "🔍 Bridge detected {} new lock transaction(s)",
            new_locks.len()
        );

        // ── 3. Relay each lock → Chain B mint ─────────────────────────────
        for tx in new_locks {
            info!(
                "➡️  Relaying | hash={} | {} → {} | amount={} | msg='{}'",
                &tx.hash[..16.min(tx.hash.len())],
                tx.sender,
                tx.receiver,
                tx.amount,
                tx.message
            );

            let ts = SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .unwrap_or_default()
                .as_secs();

            // Insert "relaying" status so /status can report progress
            {
                let mut events = state.relay_events.write().unwrap();
                events.insert(
                    tx.hash.clone(),
                    RelayedEvent {
                        source_tx_hash: tx.hash.clone(),
                        sender: tx.sender.clone(),
                        receiver: tx.receiver.clone(),
                        amount: tx.amount,
                        message: tx.message.clone(),
                        relay_timestamp: ts,
                        status: RelayStatus::Relaying,
                        tx_hash_b: None,
                        error: None,
                    },
                );
            }

            let mint_req = MintRequest {
                receiver: tx.receiver.clone(),
                amount: tx.amount,
                message: tx.message.clone(),
                tx_hash: tx.hash.clone(),
            };

            let mint_result = client
                .post(&format!("{}/mint", state.chain_b_url))
                .json(&mint_req)
                .send()
                .await;

            match mint_result {
                Ok(resp) => {
                    let status_code = resp.status();
                    let body: serde_json::Value = resp.json().await.unwrap_or_default();

                    if status_code.is_success() {
                        let mint_hash = body
                            .get("mint_hash")
                            .and_then(|v| v.as_str())
                            .map(|s| s.to_string());

                        // Mark as processed
                        {
                            let mut processed = state.processed_hashes.write().unwrap();
                            processed.insert(tx.hash.clone());
                        }
                        {
                            let mut total = state.total_relayed.write().unwrap();
                            *total += 1;
                        }
                        {
                            let mut bridged = state.total_tokens_bridged.write().unwrap();
                            *bridged += tx.amount;
                        }

                        // Update event to "minted"
                        {
                            let mut events = state.relay_events.write().unwrap();
                            if let Some(ev) = events.get_mut(&tx.hash) {
                                ev.status = RelayStatus::Minted;
                                ev.tx_hash_b = mint_hash.clone();
                            }
                        }

                        info!(
                            "✅ Relay success | src_hash={} | mint_hash={}",
                            &tx.hash[..16.min(tx.hash.len())],
                            mint_hash.as_deref().unwrap_or("n/a")
                        );
                    } else if status_code.as_u16() == 409 {
                        // Duplicate — mark processed to stop retrying
                        {
                            let mut processed = state.processed_hashes.write().unwrap();
                            processed.insert(tx.hash.clone());
                        }
                        {
                            let mut events = state.relay_events.write().unwrap();
                            if let Some(ev) = events.get_mut(&tx.hash) {
                                ev.status = RelayStatus::Minted; // already minted = same as done
                            }
                        }
                        warn!(
                            "⚠️  Duplicate mint detected by Chain B for hash={} — skipping",
                            &tx.hash[..16.min(tx.hash.len())]
                        );
                    } else {
                        error!("❌ Mint failed | status={} | body={}", status_code, body);
                        let mut events = state.relay_events.write().unwrap();
                        if let Some(ev) = events.get_mut(&tx.hash) {
                            ev.status = RelayStatus::Failed;
                            ev.error = Some(format!("HTTP {}: {}", status_code, body));
                        }
                    }
                }
                Err(e) => {
                    error!("❌ Could not reach Chain B: {}", e);
                    let mut events = state.relay_events.write().unwrap();
                    if let Some(ev) = events.get_mut(&tx.hash) {
                        ev.status = RelayStatus::Failed;
                        ev.error = Some(e.to_string());
                    }
                }
            }
        }
    }
}

// ─── HTTP Endpoints ───────────────────────────────────────────────────────────

/// GET /status/{tx_hash}
/// Called by the frontend every 2 s to track a specific lock → mint journey.
async fn get_status(
    state: web::Data<Arc<BridgeState>>,
    path: web::Path<String>,
) -> impl Responder {
    let tx_hash = path.into_inner();
    let events = state.relay_events.read().unwrap();

    match events.get(&tx_hash) {
        Some(ev) => HttpResponse::Ok().json(serde_json::json!({
            "lockId":   ev.source_tx_hash,
            "sender":   ev.sender,
            "amount":   ev.amount,
            "status":   ev.status,
            "txHashB":  ev.tx_hash_b,
            "error":    ev.error,
        })),
        None => {
            // Lock seen on Chain A but relay hasn't started yet → "pending"
            HttpResponse::Ok().json(serde_json::json!({
                "lockId": tx_hash,
                "status": "pending",
                "txHashB": null,
                "error":  null,
            }))
        }
    }
}

async fn get_relay_log(state: web::Data<Arc<BridgeState>>) -> impl Responder {
    let events = state.relay_events.read().unwrap();
    let total = state.total_relayed.read().unwrap();
    let bridged = state.total_tokens_bridged.read().unwrap();
    let log: Vec<&RelayedEvent> = events.values().collect();
    HttpResponse::Ok().json(serde_json::json!({
        "service": "Bridge Relay",
        "total_relayed": *total,
        "total_tokens_bridged": *bridged,
        "event_count": log.len(),
        "events": log
    }))
}

async fn get_stats(state: web::Data<Arc<BridgeState>>) -> impl Responder {
    let processed = state.processed_hashes.read().unwrap();
    let total = state.total_relayed.read().unwrap();
    let bridged = state.total_tokens_bridged.read().unwrap();
    let events = state.relay_events.read().unwrap();

    let successes = events.values().filter(|e| e.status == RelayStatus::Minted).count();
    let failures = events.values().filter(|e| e.status == RelayStatus::Failed).count();

    HttpResponse::Ok().json(serde_json::json!({
        "service": "Bridge",
        "chain_a": state.chain_a_url,
        "chain_b": state.chain_b_url,
        "processed_tx_count": processed.len(),
        "total_relayed": *total,
        "total_tokens_bridged": *bridged,
        "successful_relays": successes,
        "failed_relays": failures
    }))
}

async fn health(state: web::Data<Arc<BridgeState>>) -> impl Responder {
    let total = state.total_relayed.read().unwrap();
    HttpResponse::Ok().json(serde_json::json!({
        "service": "Bridge",
        "status": "running",
        "port": 8002,
        "total_relayed": *total,
        "chain_a": state.chain_a_url,
        "chain_b": state.chain_b_url
    }))
}

// ─── Main ─────────────────────────────────────────────────────────────────────

#[actix_web::main]
async fn main() -> std::io::Result<()> {
    env_logger::init_from_env(env_logger::Env::default().default_filter_or("info"));

    let chain_a_url =
        std::env::var("CHAIN_A_URL").unwrap_or_else(|_| "http://localhost:8000".to_string());
    let chain_b_url =
        std::env::var("CHAIN_B_URL").unwrap_or_else(|_| "http://localhost:8001".to_string());

    info!("🌉 Bridge starting on port 8002...");
    info!("   Chain A → {}", chain_a_url);
    info!("   Chain B → {}", chain_b_url);

    let state = Arc::new(BridgeState {
        processed_hashes: RwLock::new(HashSet::new()),
        relay_events: RwLock::new(HashMap::new()),
        total_relayed: RwLock::new(0),
        total_tokens_bridged: RwLock::new(0),
        chain_a_url,
        chain_b_url,
    });

    // Spawn the async relay loop
    let relay_state = Arc::clone(&state);
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(5))
        .build()
        .expect("Failed to build HTTP client");

    tokio::spawn(async move {
        relay_loop(client, relay_state).await;
    });

    let data = web::Data::new(state);

    HttpServer::new(move || {
        App::new()
            .wrap(
                Cors::default()
                    .allow_any_origin()
                    .allow_any_method()
                    .allow_any_header(),
            )
            .app_data(data.clone())
            .route("/health", web::get().to(health))
            .route("/status/{tx_hash}", web::get().to(get_status))
            .route("/relay-log", web::get().to(get_relay_log))
            .route("/stats", web::get().to(get_stats))
    })
    .bind("0.0.0.0:8002")?
    .run()
    .await
}