use chrono::NaiveDateTime;
use serde::{Deserialize, Serialize};
use serde_json::Value;

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct Book {
    pub id: String,
    pub title: String,
    pub author: String,
    pub isbn: String,
    pub stock_code: String,
    pub publisher: String,
    pub published_year: i32,
    pub category: String,
    pub synopsis: String,
    pub cover_url: Option<String>,
    pub catalog_metadata: Option<Value>,
    pub cover_accent: String,
    pub cover_pattern: String,
    pub total_stock: i32,
    pub available_stock: i32,
    pub created_at: NaiveDateTime,
    pub updated_at: NaiveDateTime,
}

#[derive(Debug, Deserialize)]
pub struct BookInput {
    pub title: String,
    pub author: String,
    pub isbn: String,
    pub stock_code: String,
    pub publisher: String,
    pub published_year: i32,
    pub category: String,
    pub synopsis: String,
    pub cover_url: Option<String>,
    pub total_stock: i32,
}

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct User {
    pub id: String,
    pub name: String,
    pub email: String,
    pub role: String,
    pub member_code: String,
    pub is_active: bool,
    pub created_at: NaiveDateTime,
}

#[derive(Debug, Deserialize)]
pub struct LoginRequest {
    pub email: String,
    pub password: String,
}

#[derive(Debug, Deserialize)]
pub struct RegisterRequest {
    pub name: String,
    pub email: String,
    pub password: String,
}

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct Loan {
    pub id: String,
    pub book_id: String,
    pub user_id: String,
    pub user_name: String,
    pub member_code: String,
    pub status: String,
    pub requested_at: NaiveDateTime,
    pub approved_at: Option<NaiveDateTime>,
    pub borrowed_at: Option<NaiveDateTime>,
    pub due_date: Option<NaiveDateTime>,
    pub returned_at: Option<NaiveDateTime>,
    pub extension_count: i32,
    pub rejection_reason: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CreateLoanRequest {
    pub book_id: String,
    pub user_id: String,
    pub user_name: String,
    pub member_code: String,
}

#[derive(Debug, Deserialize)]
pub struct RejectLoanRequest {
    pub reason: Option<String>,
}

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct ActivityLog {
    pub id: String,
    pub timestamp: NaiveDateTime,
    pub actor_name: String,
    pub actor_email: String,
    pub actor_role: String,
    pub category: String,
    pub action: String,
    pub target: String,
    pub details: String,
}
