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
pub struct Transaction {
    pub id: String,
    pub sender: String,
    pub receiver: String,
    pub amount: u128,
    pub message: String,
    pub timestamp: u64,
    pub hash: String,
    pub tx_type: String, // "transfer" or "lock"
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Block {
    pub index: u64,
    pub timestamp: u64,
    pub transactions: Vec<Transaction>,
    pub previous_hash: String,
    pub hash: String,
    pub nonce: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Blockchain {
    pub chain: Vec<Block>,
    pub pending_transactions: Vec<Transaction>,
}

#[derive(Debug)]
pub struct AppState {
    pub balances: RwLock<HashMap<String, u128>>,
    pub transactions: RwLock<Vec<Transaction>>,
    pub blockchain: RwLock<Blockchain>,
    pub locked_tx_ids: RwLock<HashSet<String>>,
}

// ─── Request / Response Types ────────────────────────────────────────────────

#[derive(Debug, Deserialize)]
pub struct LockRequest {
    pub sender: String,
    pub receiver: String,
    pub amount: u128,
    pub message: String,
}

#[derive(Debug, Serialize)]
pub struct LockResponse {
    pub success: bool,
    pub tx_hash: String,
    pub lock_id: String,
    pub message: String,
    pub transaction: Option<Transaction>,
}

#[derive(Debug, Serialize)]
pub struct BalanceResponse {
    pub address: String,
    pub balance: u128,
}

#[derive(Debug, Serialize)]
pub struct TransactionsResponse {
    pub count: usize,
    pub transactions: Vec<Transaction>,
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

fn generate_tx_hash(sender: &str, receiver: &str, amount: u128, message: &str, timestamp: u64) -> String {
    let raw = format!("{}:{}:{}:{}:{}", sender, receiver, amount, message, timestamp);
    sha256(&raw)
}

fn generate_block_hash(index: u64, timestamp: u64, previous_hash: &str, nonce: u64, tx_root: &str) -> String {
    let raw = format!("{}:{}:{}:{}:{}", index, timestamp, previous_hash, nonce, tx_root);
    sha256(&raw)
}

fn compute_tx_merkle_root(transactions: &[Transaction]) -> String {
    if transactions.is_empty() {
        return sha256("empty");
    }
    let combined: String = transactions
        .iter()
        .map(|t| t.hash.clone())
        .collect::<Vec<_>>()
        .join("");
    sha256(&combined)
}

// ─── Blockchain Logic ─────────────────────────────────────────────────────────

fn create_genesis_block() -> Block {
    let ts = now_ts();
    let previous_hash = "0".repeat(64);
    let hash = generate_block_hash(0, ts, &previous_hash, 0, "genesis");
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
        "⛏️  Mined Block #{} | hash={} | nonce={}",
        index,
        &hash[..12],
        nonce
    );
    blockchain.chain.push(block.clone());
    block
}

// ─── Route Handlers ───────────────────────────────────────────────────────────

async fn lock_tokens(
    state: web::Data<Arc<AppState>>,
    req: web::Json<LockRequest>,
) -> impl Responder {
    let sender = req.sender.trim().to_string();
    let receiver = req.receiver.trim().to_string();
    let amount = req.amount;
    let message = req.message.trim().to_string();

    if sender.is_empty() || receiver.is_empty() {
        return HttpResponse::BadRequest().json(LockResponse {
            success: false,
            tx_hash: String::new(),
            lock_id: String::new(),
            message: "sender and receiver must not be empty".into(),
            transaction: None,
        });
    }
    if amount == 0 {
        return HttpResponse::BadRequest().json(LockResponse {
            success: false,
            tx_hash: String::new(),
            lock_id: String::new(),
            message: "amount must be greater than 0".into(),
            transaction: None,
        });
    }

    // Check and deduct balance
    {
        let mut balances = state.balances.write().unwrap();
        let bal = balances.entry(sender.clone()).or_insert(0);
        if *bal < amount {
            warn!(
                "🚫 Lock failed: {} has {} but tried to lock {}",
                sender, bal, amount
            );
            return HttpResponse::BadRequest().json(LockResponse {
                success: false,
                tx_hash: String::new(),
                lock_id: String::new(),
                message: format!("Insufficient balance: have {}, need {}", bal, amount),
                transaction: None,
            });
        }
        *bal -= amount;
        info!(
            "🔒 Locked {} tokens from {} → new balance: {}",
            amount, sender, *bal
        );
    }

    let timestamp = now_ts();
    let hash = generate_tx_hash(&sender, &receiver, amount, &message, timestamp);
    let tx_id = uuid::Uuid::new_v4().to_string();

    let tx = Transaction {
        id: tx_id.clone(),
        sender: sender.clone(),
        receiver: receiver.clone(),
        amount,
        message: message.clone(),
        timestamp,
        hash: hash.clone(),
        tx_type: "lock".to_string(),
    };

    // Store transaction
    {
        let mut txs = state.transactions.write().unwrap();
        txs.push(tx.clone());
    }

    // Mark lock id
    {
        let mut locked = state.locked_tx_ids.write().unwrap();
        locked.insert(tx_id.clone());
    }

    // Add to blockchain pending pool and mine
    {
        let mut blockchain = state.blockchain.write().unwrap();
        blockchain.pending_transactions.push(tx.clone());
        mine_block(&mut blockchain);
    }

    info!(
        "✅ Lock TX created | hash={} | sender={} | receiver={} | amount={} | msg='{}'",
        &hash[..16],
        sender,
        receiver,
        amount,
        message
    );

    // Return lock_id = tx hash so the relayer/frontend can poll /status/{lock_id}
    HttpResponse::Ok().json(LockResponse {
        success: true,
        tx_hash: hash.clone(),
        lock_id: hash,
        message: format!(
            "Locked {} tokens from {} to {} with message: '{}'",
            amount, sender, receiver, message
        ),
        transaction: Some(tx),
    })
}

async fn get_balance(
    state: web::Data<Arc<AppState>>,
    path: web::Path<String>,
) -> impl Responder {
    let address = path.into_inner();
    let balances = state.balances.read().unwrap();
    let balance = *balances.get(&address).unwrap_or(&0);
    HttpResponse::Ok().json(BalanceResponse { address, balance })
}

async fn get_transactions(state: web::Data<Arc<AppState>>) -> impl Responder {
    let txs = state.transactions.read().unwrap();
    HttpResponse::Ok().json(TransactionsResponse {
        count: txs.len(),
        transactions: txs.clone(),
    })
}

async fn get_blockchain(state: web::Data<Arc<AppState>>) -> impl Responder {
    let bc = state.blockchain.read().unwrap();
    HttpResponse::Ok().json(BlockchainResponse {
        block_count: bc.chain.len(),
        chain: bc.chain.clone(),
    })
}

async fn fund_account(
    state: web::Data<Arc<AppState>>,
    path: web::Path<String>,
    body: web::Json<serde_json::Value>,
) -> impl Responder {
    let address = path.into_inner();
    let amount: u128 = body
        .get("amount")
        .and_then(|v| v.as_u64())
        .unwrap_or(1000) as u128;
    let mut balances = state.balances.write().unwrap();
    let bal = balances.entry(address.clone()).or_insert(0);
    *bal += amount;
    info!(
        "💰 Funded {} with {} tokens → balance: {}",
        address, amount, *bal
    );
    HttpResponse::Ok().json(serde_json::json!({
        "success": true,
        "address": address,
        "funded": amount,
        "new_balance": *bal
    }))
}

async fn health() -> impl Responder {
    HttpResponse::Ok().json(serde_json::json!({
        "service": "Chain A",
        "status": "running",
        "port": 8000
    }))
}

// ─── Main ─────────────────────────────────────────────────────────────────────

#[actix_web::main]
async fn main() -> std::io::Result<()> {
    env_logger::init_from_env(env_logger::Env::default().default_filter_or("info"));

    info!("⛓️  Chain A starting on port 8000...");

    // Pre-fund demo accounts
    let mut initial_balances = HashMap::new();
    initial_balances.insert("assets1".to_string(), 10_000u128);
    initial_balances.insert("assets2".to_string(), 5_000u128);
    initial_balances.insert("assets3".to_string(), 7_500u128);

    let genesis_blockchain = Blockchain {
        chain: vec![create_genesis_block()],
        pending_transactions: vec![],
    };
    info!(
        "🌱 Genesis block created: {}",
        genesis_blockchain.chain[0].hash
    );

    let state = Arc::new(AppState {
        balances: RwLock::new(initial_balances),
        transactions: RwLock::new(Vec::new()),
        blockchain: RwLock::new(genesis_blockchain),
        locked_tx_ids: RwLock::new(HashSet::new()),
    });

    info!("💰 Pre-funded accounts: assets1=10000, assets2=5000, assets3=7500");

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
            .route("/lock", web::post().to(lock_tokens))
            .route("/balance/{address}", web::get().to(get_balance))
            .route("/transactions", web::get().to(get_transactions))
            .route("/blockchain", web::get().to(get_blockchain))
            .route("/fund/{address}", web::post().to(fund_account))
    })
    .bind("0.0.0.0:8000")?
    .run()
    .await
}