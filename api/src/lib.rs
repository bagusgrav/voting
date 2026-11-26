pub mod db;
mod solana_anchor;

use axum::{
    Json, Router,
    extract::State,
    http::{Method, StatusCode},
    response::IntoResponse,
    routing::{get, post},
};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use sqlx::SqlitePool;
use tower_http::cors::{Any, CorsLayer};

#[derive(Debug, Deserialize)]
struct SubmitVote {
    nullifier: String,
    ballot_payload: String,
    signature: String,
}

#[derive(Debug, Serialize, sqlx::FromRow)]
struct Vote {
    id: i64,
    nullifier: String,
    ballot_payload: String,
    signature: String,
}

#[derive(Serialize)]
struct ApiMessage {
    status: &'static str,
}

#[derive(Serialize)]
struct ApiError {
    error: &'static str,
}

#[derive(Serialize)]
struct AnchorResponse {
    tx_signature: String,
}

pub fn app(pool: SqlitePool) -> Router {
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods([Method::GET, Method::POST, Method::OPTIONS])
        .allow_headers(Any);

    Router::new()
        .route("/submit_vote", post(submit_vote))
        .route("/results", get(results))
        .route("/api/anchor", post(anchor))
        .layer(cors)
        .with_state(pool)
}

async fn submit_vote(
    State(pool): State<SqlitePool>,
    Json(vote): Json<SubmitVote>,
) -> impl IntoResponse {
    let result =
        sqlx::query("INSERT INTO votes (nullifier, ballot_payload, signature) VALUES (?, ?, ?)")
            .bind(vote.nullifier)
            .bind(vote.ballot_payload)
            .bind(vote.signature)
            .execute(&pool)
            .await;

    match result {
        Ok(_) => (
            StatusCode::OK,
            Json(ApiMessage {
                status: "Vote recorded",
            }),
        )
            .into_response(),
        Err(error)
            if error
                .as_database_error()
                .is_some_and(|db| db.is_unique_violation()) =>
        {
            (
                StatusCode::OK,
                Json(ApiMessage {
                    status: "already_voted",
                }),
            )
                .into_response()
        }
        Err(error) => {
            eprintln!("Failed to record vote: {error}");
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(ApiError {
                    error: "Failed to record vote",
                }),
            )
                .into_response()
        }
    }
}

async fn results(
    State(pool): State<SqlitePool>,
) -> Result<Json<Vec<Vote>>, (StatusCode, Json<ApiError>)> {
    let votes = sqlx::query_as::<_, Vote>(
        "SELECT id, nullifier, ballot_payload, signature FROM votes ORDER BY id",
    )
    .fetch_all(&pool)
    .await
    .map_err(|error| {
        eprintln!("Failed to retrieve votes: {error}");
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(ApiError {
                error: "Failed to retrieve votes",
            }),
        )
    })?;

    Ok(Json(votes))
}

async fn anchor(
    State(pool): State<SqlitePool>,
) -> impl IntoResponse {
    // Fetch all votes
    let votes = match sqlx::query_as::<_, Vote>(
        "SELECT id, nullifier, ballot_payload, signature FROM votes ORDER BY id",
    )
    .fetch_all(&pool)
    .await
    {
        Ok(v) => v,
        Err(e) => {
            eprintln!("Failed to retrieve votes for anchoring: {e}");
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(ApiError { error: "Failed to retrieve votes" }),
            )
                .into_response();
        }
    };

    // Serialize votes to JSON and compute SHA-256 hash
    let votes_json = match serde_json::to_string(&votes) {
        Ok(s) => s,
        Err(e) => {
            eprintln!("Failed to serialize votes: {e}");
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(ApiError { error: "Failed to serialize votes" }),
            )
                .into_response();
        }
    };
    let hash_bytes = Sha256::digest(votes_json.as_bytes());
    let hash_hex = format!("{:x}", hash_bytes);

    // Anchor to Solana
    let tx_signature = match solana_anchor::anchor_hash_to_solana(&hash_hex).await {
        Ok(sig) => sig,
        Err(e) => {
            eprintln!("Solana anchoring failed: {e}");
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(ApiError { error: "Solana anchoring failed" }),
            )
                .into_response();
        }
    };

    // Insert audit record
    if let Err(e) = sqlx::query(
        "INSERT INTO audit_anchors (batch_hash, tx_signature) VALUES (?, ?)"
    )
    .bind(&hash_hex)
    .bind(&tx_signature)
    .execute(&pool)
    .await
    {
        eprintln!("Failed to insert audit record: {e}");
    }

    (
        StatusCode::OK,
        Json(AnchorResponse { tx_signature }),
    )
        .into_response()
}
