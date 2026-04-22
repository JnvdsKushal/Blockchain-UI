use actix_web::{web, App, HttpServer, HttpResponse, Responder};
use serde::{Deserialize, Serialize};
use sha2::{Sha256, Digest};
use std::collections::{HashMap, HashSet};
use std::sync::{Arc, RwLock};
use std::time::{SystemTime, UNIX_EPOCH};
use log::{info, warn};
use actix_cors::Cors;

// ─── Data Structures ────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MintedTransaction {
    pub id: String,
    pub receiver: String,
    pub amount: u128,
    pub message: String,
    pub source_tx_hash: String,
    pub mint_hash: String,
    pub timestamp: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Block {
    pub index: u64,
    pub timestamp: u64,
    pub transactions: Vec<MintedTransaction>,
    pub previous_hash: String,
    pub hash: String,
    pub nonce: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Blockchain {
    pub chain: Vec<Block>,
    pub pending_transactions: Vec<MintedTransaction>,
}

#[derive(Debug)]
pub struct AppState {
    pub balances: RwLock<HashMap<String, u128>>,
    pub received_data: RwLock<Vec<MintedTransaction>>,
    pub processed_lock_ids: RwLock<HashSet<String>>,
    pub blockchain: RwLock<Blockchain>,
    pub total_minted: RwLock<u128>,
}

// ─── Request / Response Types ────────────────────────────────────────────────

#[derive(Debug, Deserialize)]
pub struct MintRequest {
    pub receiver: String,
    pub amount: u128,
    pub message: String,
    pub tx_hash: String,
}

#[derive(Debug, Serialize)]
pub struct MintResponse {
    pub success: bool,
    pub mint_hash: String,
    pub message: String,
    pub transaction: Option<MintedTransaction>,
    pub duplicate: bool,
}

#[derive(Debug, Serialize)]
pub struct BalanceResponse {
    pub address: String,
    pub balance: u128,
    pub chain: String,
}

#[derive(Debug, Serialize)]
pub struct ReceivedDataResponse {
    pub count: usize,
    pub total_minted: u128,
    pub data: Vec<MintedTransaction>,
}

#[derive(Debug, Serialize)]
pub struct BlockchainResponse {
    pub block_count: usize,
    pub chain: Vec<Block>,
}

// ─── Hashing Helpers ─────────────────────────────────────────────────────────

fn sha256(input: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(input.as_bytes());
    hex::encode(hasher.finalize())
}

fn now_ts() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs()
}

fn generate_mint_hash(receiver: &str, amount: u128, source_hash: &str, timestamp: u64) -> String {
    let raw = format!("MINT:{}:{}:{}:{}", receiver, amount, source_hash, timestamp);
    sha256(&raw)
}

fn generate_block_hash(
    index: u64,
    timestamp: u64,
    previous_hash: &str,
    nonce: u64,
    tx_root: &str,
) -> String {
    let raw = format!(
        "CHAIN_B:{}:{}:{}:{}:{}",
        index, timestamp, previous_hash, nonce, tx_root
    );
    sha256(&raw)
}

fn compute_tx_merkle_root(transactions: &[MintedTransaction]) -> String {
    if transactions.is_empty() {
        return sha256("empty");
    }
    let combined: String = transactions
        .iter()
        .map(|t| t.mint_hash.clone())
        .collect::<Vec<_>>()
        .join("");
    sha256(&combined)
}

// ─── Blockchain Logic ─────────────────────────────────────────────────────────

fn create_genesis_block() -> Block {
    let ts = now_ts();
    let previous_hash = "0".repeat(64);
    let hash = generate_block_hash(0, ts, &previous_hash, 0, "genesis_chain_b");
    Block {
        index: 0,
        timestamp: ts,
        transactions: vec![],
        previous_hash,
        hash,
        nonce: 0,
    }
}

fn mine_block(blockchain: &mut Blockchain) -> Block {
    let pending = blockchain.pending_transactions.drain(..).collect::<Vec<_>>();
    let index = blockchain.chain.len() as u64;
    let previous_hash = blockchain
        .chain
        .last()
        .map(|b| b.hash.clone())
        .unwrap_or_else(|| "0".repeat(64));
    let timestamp = now_ts();
    let tx_root = compute_tx_merkle_root(&pending);

    let mut nonce = 0u64;
    let mut hash = generate_block_hash(index, timestamp, &previous_hash, nonce, &tx_root);
    while !hash.starts_with("00") {
        nonce += 1;
        hash = generate_block_hash(index, timestamp, &previous_hash, nonce, &tx_root);
    }

    let block = Block {
        index,
        timestamp,
        transactions: pending,
        previous_hash,
        hash: hash.clone(),
        nonce,
    };

    info!(
        "⛏️  [Chain B] Mined Block #{} | hash={} | nonce={}",
        index,
        &hash[..12],
        nonce
    );
    blockchain.chain.push(block.clone());
    block
}

// ─── Route Handlers ───────────────────────────────────────────────────────────

async fn mint_tokens(
    state: web::Data<Arc<AppState>>,
    req: web::Json<MintRequest>,
) -> impl Responder {
    let receiver = req.receiver.trim().to_string();
    let amount = req.amount;
    let message = req.message.trim().to_string();
    let tx_hash = req.tx_hash.trim().to_string();

    if receiver.is_empty() || tx_hash.is_empty() {
        return HttpResponse::BadRequest().json(MintResponse {
            success: false,
            mint_hash: String::new(),
            message: "receiver and tx_hash must not be empty".into(),
            transaction: None,
            duplicate: false,
        });
    }

    // ── Duplicate mint protection ───────────────────────────────────────────
    {
        let processed = state.processed_lock_ids.read().unwrap();
        if processed.contains(&tx_hash) {
            warn!(
                "⚠️  Duplicate mint attempt for tx_hash={}",
                &tx_hash[..16.min(tx_hash.len())]
            );
            return HttpResponse::Conflict().json(MintResponse {
                success: false,
                mint_hash: String::new(),
                message: format!(
                    "Transaction {} already minted — double-spend prevented",
                    &tx_hash[..16.min(tx_hash.len())]
                ),
                transaction: None,
                duplicate: true,
            });
        }
    }

    let timestamp = now_ts();
    let mint_hash = generate_mint_hash(&receiver, amount, &tx_hash, timestamp);
    let id = uuid::Uuid::new_v4().to_string();

    // Credit balance
    {
        let mut balances = state.balances.write().unwrap();
        let bal = balances.entry(receiver.clone()).or_insert(0);
        *bal += amount;
        info!(
            "🪙  Minted {} tokens to {} | balance now: {}",
            amount, receiver, *bal
        );
    }

    let tx = MintedTransaction {
        id,
        receiver: receiver.clone(),
        amount,
        message: message.clone(),
        source_tx_hash: tx_hash.clone(),
        mint_hash: mint_hash.clone(),
        timestamp,
    };

    // Mark as processed
    {
        let mut processed = state.processed_lock_ids.write().unwrap();
        processed.insert(tx_hash.clone());
    }

    // Store received data
    {
        let mut data = state.received_data.write().unwrap();
        data.push(tx.clone());
    }

    // Update total minted counter
    {
        let mut total = state.total_minted.write().unwrap();
        *total += amount;
    }

    // Add to blockchain and mine
    {
        let mut blockchain = state.blockchain.write().unwrap();
        blockchain.pending_transactions.push(tx.clone());
        mine_block(&mut blockchain);
    }

    info!(
        "✅ Mint complete | mint_hash={} | receiver={} | amount={} | src_tx={} | data='{}'",
        &mint_hash[..16],
        receiver,
        amount,
        &tx_hash[..16.min(tx_hash.len())],
        message
    );

    HttpResponse::Ok().json(MintResponse {
        success: true,
        mint_hash,
        message: format!(
            "Minted {} tokens to {} with cross-chain message: '{}'",
            amount, receiver, message
        ),
        transaction: Some(tx),
        duplicate: false,
    })
}

async fn get_balance(
    state: web::Data<Arc<AppState>>,
    path: web::Path<String>,
) -> impl Responder {
    let address = path.into_inner();
    let balances = state.balances.read().unwrap();
    let balance = *balances.get(&address).unwrap_or(&0);
    HttpResponse::Ok().json(BalanceResponse {
        address,
        balance,
        chain: "Chain B".to_string(),
    })
}

async fn get_received_data(state: web::Data<Arc<AppState>>) -> impl Responder {
    let data = state.received_data.read().unwrap();
    let total = state.total_minted.read().unwrap();
    HttpResponse::Ok().json(ReceivedDataResponse {
        count: data.len(),
        total_minted: *total,
        data: data.clone(),
    })
}

async fn get_blockchain(state: web::Data<Arc<AppState>>) -> impl Responder {
    let bc = state.blockchain.read().unwrap();
    HttpResponse::Ok().json(BlockchainResponse {
        block_count: bc.chain.len(),
        chain: bc.chain.clone(),
    })
}

async fn get_stats(state: web::Data<Arc<AppState>>) -> impl Responder {
    let balances = state.balances.read().unwrap();
    let data = state.received_data.read().unwrap();
    let processed = state.processed_lock_ids.read().unwrap();
    let total = state.total_minted.read().unwrap();
    HttpResponse::Ok().json(serde_json::json!({
        "chain": "Chain B",
        "total_minted": *total,
        "unique_receivers": balances.len(),
        "minted_transactions": data.len(),
        "processed_source_hashes": processed.len(),
        "balances": balances.clone()
    }))
}

async fn health() -> impl Responder {
    HttpResponse::Ok().json(serde_json::json!({
        "service": "Chain B",
        "status": "running",
        "port": 8001
    }))
}

// ─── Main ─────────────────────────────────────────────────────────────────────

#[actix_web::main]
async fn main() -> std::io::Result<()> {
    env_logger::init_from_env(env_logger::Env::default().default_filter_or("info"));

    info!("⛓️  Chain B starting on port 8001...");

    let genesis = create_genesis_block();
    info!("🌱 Genesis block created: {}", genesis.hash);

    let state = Arc::new(AppState {
        balances: RwLock::new(HashMap::new()),
        received_data: RwLock::new(Vec::new()),
        processed_lock_ids: RwLock::new(HashSet::new()),
        blockchain: RwLock::new(Blockchain {
            chain: vec![genesis],
            pending_transactions: vec![],
        }),
        total_minted: RwLock::new(0),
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
            .app_data(web::JsonConfig::default().error_handler(|err, _req| {
                let msg = format!("JSON parse error: {}", err);
                actix_web::error::InternalError::from_response(
                    err,
                    HttpResponse::BadRequest()
                        .json(serde_json::json!({"error": msg})),
                )
                .into()
            }))
            .route("/health", web::get().to(health))
            .route("/mint", web::post().to(mint_tokens))
            .route("/balance/{address}", web::get().to(get_balance))
            .route("/received-data", web::get().to(get_received_data))
            .route("/blockchain", web::get().to(get_blockchain))
            .route("/stats", web::get().to(get_stats))
    })
    .bind("0.0.0.0:8001")?
    .run()
    .await
}