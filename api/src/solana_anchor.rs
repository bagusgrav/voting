use std::env;

use solana_client::nonblocking::rpc_client::RpcClient;
use solana_sdk::{
    signature::{Keypair, Signer},
    transaction::Transaction,
};
use spl_memo::build_memo;

/// Anchors a given hash to Solana Devnet using the Memo program.
/// Returns the transaction signature on success.
pub async fn anchor_hash_to_solana(hash_to_anchor: &str) -> Result<String, String> {
    // Load environment variables (e.g., SOLANA_KEYPAIR)
    let _ = dotenvy::dotenv();

    let keypair_base58 = env::var("SOLANA_KEYPAIR")
        .map_err(|e| format!("Missing SOLANA_KEYPAIR env var: {e}"))?;
    let keypair_bytes = bs58::decode(&keypair_base58)
        .into_vec()
        .map_err(|e| format!("Failed to decode SOLANA_KEYPAIR: {e}"))?;
    let keypair = Keypair::try_from(&keypair_bytes[..])
        .map_err(|e| format!("Invalid SOLANA_KEYPAIR bytes: {e}"))?;

    // Connect to Solana Devnet
    let client = RpcClient::new("https://api.devnet.solana.com".to_string());

    // Build memo instruction with payload VOTE_ANCHOR:<hash>
    let memo_data = format!("VOTE_ANCHOR:{}", hash_to_anchor);
    let memo_ix = build_memo(memo_data.as_bytes(), &[]);

    // Get recent blockhash
    let recent_blockhash = client
        .get_latest_blockhash()
        .await
        .map_err(|e| format!("Failed to get recent blockhash: {e}"))?;

    // Create and sign transaction
    let tx = Transaction::new_signed_with_payer(
        &[memo_ix],
        Some(&keypair.pubkey()),
        &[&keypair],
        recent_blockhash,
    );

    // Send transaction and await confirmation
    let signature = client
        .send_and_confirm_transaction(&tx)
        .await
        .map_err(|e| format!("Transaction failed: {e}"))?;

    Ok(signature.to_string())
}
