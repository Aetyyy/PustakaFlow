mod db;
mod models;

use axum::{
    extract::{
        ws::{Message, WebSocket, WebSocketUpgrade},
        Path, Query, State,
    },
    http::{header, HeaderMap, HeaderValue, Method, StatusCode},
    response::{IntoResponse, Json},
    routing::{get, patch, post},
    Extension, Router,
};
use tokio::sync::broadcast;
use argon2::{
    password_hash::{rand_core::OsRng, PasswordHash, PasswordHasher, PasswordVerifier, SaltString},
    Argon2,
};
use chrono::{Duration, Utc};
use models::{
    ActivityLog, Book, BookInput, CreateLoanRequest, Loan, LoginRequest, RegisterRequest,
    RejectLoanRequest, User,
};
use serde::Deserialize;
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use sqlx::PgPool;
use std::env;
use tower_http::{compression::CompressionLayer, cors::CorsLayer};
use uuid::Uuid;

const MAX_BORROW_LIMIT: i64 = 3;
const LOAN_DAYS: i64 = 7;
const DEMO_EMAILS: [&str; 2] = ["admin@pustakaflow.id", "anggota@pustakaflow.id"];
const MASKED_EMAIL: &str = "••••••••";

fn is_demo_email(email: &str) -> bool {
    let lower = email.trim().to_lowercase();
    DEMO_EMAILS.contains(&lower.as_str())
}

async fn is_demo_user_id(pool: &PgPool, user_id: &str) -> bool {
    let email: Option<String> = sqlx::query_scalar(
        r#"SELECT lower(email) FROM public.users WHERE id = $1"#,
    )
    .bind(user_id)
    .fetch_optional(pool)
    .await
    .ok()
    .flatten();
    email.map(|em| is_demo_email(&em)).unwrap_or(false)
}

fn friendly_db_error(context: &str, err: sqlx::Error) -> (StatusCode, String) {
    eprintln!("[DB ERROR] {context}: {err}");
    if let sqlx::Error::Database(db_err) = &err {
        let code = db_err.code().unwrap_or_default();
        let constraint = db_err.constraint().unwrap_or_default().to_lowercase();
        if code == "23505" {
            if constraint.contains("email") {
                return (StatusCode::CONFLICT, "ERR_EMAIL_EXISTS".to_string());
            }
            if constraint.contains("isbn") {
                return (StatusCode::CONFLICT, "ERR_ISBN_EXISTS".to_string());
            }
            if constraint.contains("stock_code") {
                return (StatusCode::CONFLICT, "ERR_STOCK_CODE_EXISTS".to_string());
            }
            if constraint.contains("member_code") {
                return (StatusCode::CONFLICT, "ERR_MEMBER_CODE_EXISTS".to_string());
            }
            return (StatusCode::CONFLICT, "ERR_DUPLICATE_DATA".to_string());
        }
        if code == "23503" {
            return (StatusCode::BAD_REQUEST, "ERR_DATA_IN_USE".to_string());
        }
        if code == "22P02" || code == "23514" {
            return (StatusCode::BAD_REQUEST, "ERR_INVALID_INPUT".to_string());
        }
    }
    (StatusCode::INTERNAL_SERVER_ERROR, "ERR_SERVER".to_string())
}

async fn ensure_not_demo_user(pool: &PgPool, user_id: &str) -> Result<(), (StatusCode, String)> {
    if is_demo_user_id(pool, user_id).await {
        return Err((StatusCode::FORBIDDEN, "ERR_DEMO_READONLY".to_string()));
    }
    Ok(())
}

fn hash_password(password: &str) -> String {
    let salt = SaltString::generate(&mut OsRng);
    Argon2::default()
        .hash_password(password.as_bytes(), &salt)
        .expect("Argon2id hashing failed")
        .to_string()
}

/// Returns (is_valid, needs_rehash_to_argon2id)
fn verify_password(password: &str, stored: &str) -> (bool, bool) {
    if stored.starts_with("$argon2") {
        let ok = PasswordHash::new(stored)
            .ok()
            .map(|parsed| {
                Argon2::default()
                    .verify_password(password.as_bytes(), &parsed)
                    .is_ok()
            })
            .unwrap_or(false);
        return (ok, false);
    }
    if let Some(rest) = stored.strip_prefix("s$") {
        if let Some((salt, expected)) = rest.split_once('$') {
            let mut hasher = Sha256::new();
            hasher.update(salt.as_bytes());
            hasher.update(b":");
            hasher.update(password.as_bytes());
            return (hex::encode(hasher.finalize()) == expected, true);
        }
    }
    // Legacy unsalted SHA-256 fallback for existing seeded accounts (rehashed on login)
    let mut hasher = Sha256::new();
    hasher.update(password.as_bytes());
    (hex::encode(hasher.finalize()) == stored, true)
}

fn get_auth_secret() -> String {
    match env::var("AUTH_SECRET") {
        Ok(secret) if !secret.trim().is_empty() => secret,
        _ => {
            eprintln!(
                "WARNING: AUTH_SECRET is not set; using development fallback secret. Set AUTH_SECRET in production!"
            );
            "dev-only-change-AUTH_SECRET".to_string()
        }
    }
}

fn sign_token(user_id: &str, role: &str) -> String {
    let exp = (Utc::now() + Duration::days(7)).timestamp();
    let payload = format!("{user_id}.{role}.{exp}");
    let mut hasher = Sha256::new();
    hasher.update(get_auth_secret().as_bytes());
    hasher.update(b":");
    hasher.update(payload.as_bytes());
    let sig = hex::encode(hasher.finalize());
    format!("{payload}.{sig}")
}

fn verify_token(token: &str) -> Option<(String, String)> {
    let mut parts = token.split('.');
    let user_id = parts.next()?;
    let role = parts.next()?;
    let exp_str = parts.next()?;
    let sig = parts.next()?;
    if parts.next().is_some() {
        return None;
    }
    let exp: i64 = exp_str.parse().ok()?;
    if Utc::now().timestamp() > exp {
        return None;
    }
    let payload = format!("{user_id}.{role}.{exp_str}");
    let mut hasher = Sha256::new();
    hasher.update(get_auth_secret().as_bytes());
    hasher.update(b":");
    hasher.update(payload.as_bytes());
    if hex::encode(hasher.finalize()) != sig {
        return None;
    }
    Some((user_id.to_string(), role.to_string()))
}

fn require_auth(headers: &HeaderMap) -> Result<(String, String), (StatusCode, String)> {
    let auth = headers
        .get(header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.strip_prefix("Bearer "))
        .ok_or((StatusCode::UNAUTHORIZED, "Missing authorization token".to_string()))?;

    verify_token(auth).ok_or((StatusCode::UNAUTHORIZED, "Invalid or expired token".to_string()))
}

fn require_admin(headers: &HeaderMap) -> Result<String, (StatusCode, String)> {
    let (user_id, role) = require_auth(headers)?;
    if role != "ADMIN" {
        return Err((StatusCode::FORBIDDEN, "Admin role required".to_string()));
    }
    Ok(user_id)
}

#[derive(Deserialize)]
struct BookQuery {
    q: Option<String>,
    category: Option<String>,
    limit: Option<i64>,
    offset: Option<i64>,
}

async fn health() -> Json<Value> {
    Json(json!({ "status": "ok", "service": "pustakaflow-backend" }))
}

async fn list_books(
    State(pool): State<PgPool>,
    Query(params): Query<BookQuery>,
) -> Result<Json<Vec<Book>>, (StatusCode, String)> {
    let limit = params.limit.unwrap_or(5000).clamp(1, 10000);
    let offset = params.offset.unwrap_or(0).max(0);
    let search = params.q.unwrap_or_default().trim().to_lowercase();
    let category = params.category.unwrap_or_default().trim().to_string();

    let pattern = format!("%{search}%");
    let books = sqlx::query_as::<_, Book>(
        r#"
        SELECT id, title, author, isbn, stock_code, publisher, published_year,
               category, synopsis, cover_url, catalog_metadata, cover_accent,
               cover_pattern, total_stock, available_stock, created_at, updated_at
        FROM public.books
        WHERE ($1 = '%%' OR lower(title) LIKE $1 OR lower(author) LIKE $1 OR lower(isbn) LIKE $1)
          AND ($2 = '' OR $2 = 'ALL' OR category = $2)
        ORDER BY created_at DESC, id ASC
        LIMIT $3 OFFSET $4
        "#,
    )
    .bind(pattern)
    .bind(category)
    .bind(limit)
    .bind(offset)
    .persistent(false)
    .fetch_all(&pool)
    .await
    .map_err(|e| friendly_db_error("server", e))?;

    Ok(Json(books))
}

async fn get_book(
    State(pool): State<PgPool>,
    Path(id): Path<String>,
) -> Result<Json<Book>, (StatusCode, String)> {
    let book = sqlx::query_as::<_, Book>(
        r#"
        SELECT id, title, author, isbn, stock_code, publisher, published_year,
               category, synopsis, cover_url, catalog_metadata, cover_accent,
               cover_pattern, total_stock, available_stock, created_at, updated_at
        FROM public.books
        WHERE id = $1
        "#,
    )
    .bind(id)
    .persistent(false)
    .fetch_optional(&pool)
    .await
    .map_err(|e| friendly_db_error("server", e))?
    .ok_or((StatusCode::NOT_FOUND, "Book not found".to_string()))?;

    Ok(Json(book))
}

async fn create_book(
    State(pool): State<PgPool>,
    headers: HeaderMap,
    Json(input): Json<BookInput>,
) -> Result<(StatusCode, Json<Book>), (StatusCode, String)> {
    let actor_id = require_admin(&headers)?;
    ensure_not_demo_user(&pool, &actor_id).await?;
    let id = format!("bk-{}", Uuid::new_v4().simple());
    let stock = input.total_stock.max(1);
    let book = sqlx::query_as::<_, Book>(
        r#"
        INSERT INTO public.books (
            id, title, author, isbn, stock_code, publisher, published_year,
            category, synopsis, cover_url, total_stock, available_stock, updated_at
        )
        VALUES ($1,$2,$3,$4,UPPER($5),$6,$7,$8,$9,$10,$11,$11,NOW())
        RETURNING id, title, author, isbn, stock_code, publisher, published_year,
                  category, synopsis, cover_url, catalog_metadata, cover_accent,
                  cover_pattern, total_stock, available_stock, created_at, updated_at
        "#,
    )
    .bind(id)
    .bind(input.title.trim())
    .bind(input.author.trim())
    .bind(input.isbn.trim())
    .bind(input.stock_code.trim())
    .bind(input.publisher.trim())
    .bind(input.published_year)
    .bind(input.category.trim())
    .bind(input.synopsis.trim())
    .bind(input.cover_url)
    .bind(stock)
    .fetch_one(&pool)
    .await
    .map_err(|e| friendly_db_error("request", e))?;

    let (actor_name, actor_email) = resolve_user_display(&pool, &actor_id).await;
    log_event(
        &pool,
        &actor_name,
        &actor_email,
        "ADMIN",
        "BOOK",
        "Tambah Buku",
        &book.title,
        &format!("Kode: {} | ID: {}", book.stock_code, book.id),
    )
    .await;
    Ok((StatusCode::CREATED, Json(book)))
}

async fn update_book(
    State(pool): State<PgPool>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(input): Json<BookInput>,
) -> Result<Json<Book>, (StatusCode, String)> {
    let actor_id = require_admin(&headers)?;
    ensure_not_demo_user(&pool, &actor_id).await?;
    let stock = input.total_stock.max(1);
    let book = sqlx::query_as::<_, Book>(
        r#"
        UPDATE public.books
        SET title = $2, author = $3, isbn = $4, stock_code = UPPER($5),
            publisher = $6, published_year = $7, category = $8, synopsis = $9,
            cover_url = COALESCE($10, cover_url),
            available_stock = GREATEST(0, LEAST($11, available_stock + ($11 - total_stock))),
            total_stock = $11, updated_at = NOW()
        WHERE id = $1
        RETURNING id, title, author, isbn, stock_code, publisher, published_year,
                  category, synopsis, cover_url, catalog_metadata, cover_accent,
                  cover_pattern, total_stock, available_stock, created_at, updated_at
        "#,
    )
    .bind(id)
    .bind(input.title.trim())
    .bind(input.author.trim())
    .bind(input.isbn.trim())
    .bind(input.stock_code.trim())
    .bind(input.publisher.trim())
    .bind(input.published_year)
    .bind(input.category.trim())
    .bind(input.synopsis.trim())
    .bind(input.cover_url)
    .bind(stock)
    .fetch_optional(&pool)
    .await
    .map_err(|e| friendly_db_error("request", e))?
    .ok_or((StatusCode::NOT_FOUND, "Book not found".to_string()))?;

    let (actor_name, actor_email) = resolve_user_display(&pool, &actor_id).await;
    log_event(
        &pool,
        &actor_name,
        &actor_email,
        "ADMIN",
        "BOOK",
        "Ubah Buku",
        &book.title,
        &format!("Kode: {} | ID: {}", book.stock_code, book.id),
    )
    .await;
    Ok(Json(book))
}

async fn delete_book(
    State(pool): State<PgPool>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let actor_id = require_admin(&headers)?;
    ensure_not_demo_user(&pool, &actor_id).await?;
    let book_title = resolve_book_title(&pool, &id).await;
    let deleted = sqlx::query(r#"DELETE FROM public.books WHERE id = $1"#)
        .bind(&id)
        .execute(&pool)
        .await
        .map_err(|e| friendly_db_error("request", e))?;

    if deleted.rows_affected() == 0 {
        return Err((StatusCode::NOT_FOUND, "Book not found".to_string()));
    }

    let (actor_name, actor_email) = resolve_user_display(&pool, &actor_id).await;
    log_event(
        &pool,
        &actor_name,
        &actor_email,
        "ADMIN",
        "BOOK",
        "Hapus Buku",
        &book_title,
        &format!("ID: {id} dihapus dari katalog"),
    )
    .await;
    Ok(Json(json!({ "ok": true })))
}

async fn login(
    State(pool): State<PgPool>,
    Json(input): Json<LoginRequest>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let email = input.email.trim().to_lowercase();
    let row = sqlx::query_as::<_, (String, String, String, String, String, bool, chrono::NaiveDateTime, Option<String>)>(
        r#"
        SELECT id, name, email, role::text, member_code, is_active, created_at, password_hash
        FROM public.users
        WHERE lower(email) = $1
        "#,
    )
    .bind(email)
    .fetch_optional(&pool)
    .await
    .map_err(|e| friendly_db_error("server", e))?
    .ok_or((StatusCode::UNAUTHORIZED, "Invalid email or password".to_string()))?;

    let stored = row.7.unwrap_or_default();
    if stored.trim().is_empty() {
        return Err((StatusCode::UNAUTHORIZED, "Invalid email or password".to_string()));
    }
    let (valid, needs_rehash) = verify_password(&input.password, &stored);
    if !valid {
        return Err((StatusCode::UNAUTHORIZED, "Invalid email or password".to_string()));
    }

    if !row.5 {
        return Err((StatusCode::FORBIDDEN, "Account is inactive".to_string()));
    }

    if needs_rehash {
        let new_hash = hash_password(&input.password);
        let _ = sqlx::query(
            r#"UPDATE public.users SET password_hash = $2, updated_at = NOW() WHERE id = $1"#,
        )
        .bind(&row.0)
        .bind(new_hash)
        .execute(&pool)
        .await;
    }

    let user = User {
        id: row.0,
        name: row.1,
        email: row.2,
        role: row.3,
        member_code: row.4,
        is_active: row.5,
        created_at: row.6,
    };
    let token = sign_token(&user.id, &user.role);
    let mut val = serde_json::to_value(&user).unwrap_or_else(|_| json!({}));
    if let Some(obj) = val.as_object_mut() {
        obj.insert("token".to_string(), json!(token));
    }
    Ok(Json(val))
}

async fn register(
    State(pool): State<PgPool>,
    Json(input): Json<RegisterRequest>,
) -> Result<(StatusCode, Json<Value>), (StatusCode, String)> {
    let id = format!("usr-{}", Uuid::new_v4().simple());
    let email = input.email.trim().to_lowercase();
    let member_code = format!("AGT-2026-{}", &Uuid::new_v4().simple().to_string()[..4].to_uppercase());
    let pw_hash = hash_password(&input.password);

    let user = sqlx::query_as::<_, User>(
        r#"
        INSERT INTO public.users (id, name, email, email_verified, password_hash, role, member_code, is_active, updated_at)
        VALUES ($1,$2,$3,true,$4,'MEMBER'::"UserRole",$5,true,NOW())
        RETURNING id, name, email, role::text, member_code, is_active, created_at
        "#,
    )
    .bind(id)
    .bind(input.name.trim())
    .bind(email)
    .bind(pw_hash)
    .bind(member_code)
    .fetch_one(&pool)
    .await
    .map_err(|e| friendly_db_error("request", e))?;

    let token = sign_token(&user.id, &user.role);
    let mut val = serde_json::to_value(&user).unwrap_or_else(|_| json!({}));
    if let Some(obj) = val.as_object_mut() {
        obj.insert("token".to_string(), json!(token));
    }
    Ok((StatusCode::CREATED, Json(val)))
}

async fn list_loans(
    State(pool): State<PgPool>,
    headers: HeaderMap,
) -> Result<Json<Vec<Loan>>, (StatusCode, String)> {
    let (auth_user_id, role) = require_auth(&headers)?;
    let requester_is_demo = is_demo_user_id(&pool, &auth_user_id).await;

    if requester_is_demo && role == "ADMIN" {
        let sample_book_ids: Vec<String> = sqlx::query_scalar(
            r#"SELECT id FROM public.books ORDER BY created_at DESC LIMIT 3"#,
        )
        .fetch_all(&pool)
        .await
        .unwrap_or_default();

        let b0 = sample_book_ids.first().cloned().unwrap_or_else(|| "bk-proto-1".to_string());
        let b1 = sample_book_ids.get(1).cloned().unwrap_or_else(|| b0.clone());
        let b2 = sample_book_ids.get(2).cloned().unwrap_or_else(|| b0.clone());
        let now = Utc::now().naive_utc();

        let proto_loans = vec![
            Loan {
                id: "proto-loan-1".to_string(),
                book_id: b0,
                user_id: "usr-proto-1".to_string(),
                user_name: "[PROTOTYPE] Anggota Contoh A".to_string(),
                member_code: "PROTO-001".to_string(),
                status: "PENDING_APPROVAL".to_string(),
                requested_at: now - Duration::hours(2),
                approved_at: None,
                borrowed_at: None,
                due_date: None,
                returned_at: None,
                extension_count: 0,
                rejection_reason: None,
            },
            Loan {
                id: "proto-loan-2".to_string(),
                book_id: b1,
                user_id: "usr-proto-2".to_string(),
                user_name: "[PROTOTYPE] Anggota Contoh B".to_string(),
                member_code: "PROTO-002".to_string(),
                status: "ACTIVE".to_string(),
                requested_at: now - Duration::days(3),
                approved_at: Some(now - Duration::days(3)),
                borrowed_at: Some(now - Duration::days(3)),
                due_date: Some(now + Duration::days(4)),
                returned_at: None,
                extension_count: 0,
                rejection_reason: None,
            },
            Loan {
                id: "proto-loan-3".to_string(),
                book_id: b2,
                user_id: "usr-proto-3".to_string(),
                user_name: "[PROTOTYPE] Anggota Contoh C".to_string(),
                member_code: "PROTO-003".to_string(),
                status: "RETURNED".to_string(),
                requested_at: now - Duration::days(10),
                approved_at: Some(now - Duration::days(10)),
                borrowed_at: Some(now - Duration::days(10)),
                due_date: Some(now - Duration::days(3)),
                returned_at: Some(now - Duration::days(4)),
                extension_count: 0,
                rejection_reason: None,
            },
        ];
        return Ok(Json(proto_loans));
    }

    let loans = if role == "ADMIN" {
        sqlx::query_as::<_, Loan>(
            r#"
            SELECT id, book_id, user_id, user_name, member_code, status::text,
                   requested_at, approved_at, borrowed_at, due_date, returned_at,
                   extension_count, rejection_reason
            FROM public.loans
            ORDER BY requested_at DESC
            "#,
        )
        .persistent(false)
        .fetch_all(&pool)
        .await
        .map_err(|e| friendly_db_error("list_loans_admin", e))?
    } else {
        sqlx::query_as::<_, Loan>(
            r#"
            SELECT id, book_id, user_id, user_name, member_code, status::text,
                   requested_at, approved_at, borrowed_at, due_date, returned_at,
                   extension_count, rejection_reason
            FROM public.loans
            WHERE user_id = $1
            ORDER BY requested_at DESC
            "#,
        )
        .bind(&auth_user_id)
        .persistent(false)
        .fetch_all(&pool)
        .await
        .map_err(|e| friendly_db_error("list_loans_member", e))?
    };

    Ok(Json(loans))
}

async fn request_loan(
    State(pool): State<PgPool>,
    headers: HeaderMap,
    Extension(ws_tx): Extension<broadcast::Sender<String>>,
    Json(input): Json<CreateLoanRequest>,
) -> Result<(StatusCode, Json<Loan>), (StatusCode, String)> {
    let (auth_user_id, role) = require_auth(&headers)?;
    ensure_not_demo_user(&pool, &auth_user_id).await?;
    if role != "ADMIN" && auth_user_id != input.user_id {
        return Err((StatusCode::FORBIDDEN, "Cannot request a loan for another user".to_string()));
    }
    let active_count: i64 = sqlx::query_scalar(
        r#"
        SELECT COUNT(*) FROM public.loans
        WHERE user_id = $1 AND status::text IN ('PENDING_APPROVAL', 'ACTIVE', 'EXTENSION_REQUESTED')
        "#,
    )
    .bind(&input.user_id)
    .fetch_one(&pool)
    .await
    .map_err(|e| friendly_db_error("server", e))?;

    if active_count >= MAX_BORROW_LIMIT {
        return Err((StatusCode::BAD_REQUEST, format!("Borrow quota reached ({MAX_BORROW_LIMIT} books)")));
    }

    let id = format!("ln-{}", Uuid::new_v4().simple());
    let loan = sqlx::query_as::<_, Loan>(
        r#"
        INSERT INTO public.loans (id, book_id, user_id, user_name, member_code, status, extension_count)
        VALUES ($1,$2,$3,$4,$5,'PENDING_APPROVAL'::"LoanStatus",0)
        RETURNING id, book_id, user_id, user_name, member_code, status::text,
                  requested_at, approved_at, borrowed_at, due_date, returned_at,
                  extension_count, rejection_reason
        "#,
    )
    .bind(id)
    .bind(input.book_id)
    .bind(input.user_id)
    .bind(input.user_name)
    .bind(input.member_code)
    .fetch_one(&pool)
    .await
    .map_err(|e| friendly_db_error("request", e))?;

    let event = json!({
        "type": "LOAN_CREATED",
        "user_name": loan.user_name,
        "book_id": loan.book_id,
    });
    let book_title = resolve_book_title(&pool, &loan.book_id).await;
    log_event(
        &pool,
        &loan.user_name,
        "",
        "MEMBER",
        "LOAN",
        "Pengajuan Peminjaman",
        &book_title,
        &format!("Peminjam: {} ({})", loan.user_name, loan.member_code),
    )
    .await;
    let _ = ws_tx.send(event.to_string());

    Ok((StatusCode::CREATED, Json(loan)))
}

async fn approve_loan(
    State(pool): State<PgPool>,
    headers: HeaderMap,
    Extension(ws_tx): Extension<broadcast::Sender<String>>,
    Path(id): Path<String>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let _actor_id = require_admin(&headers)?;
    ensure_not_demo_user(&pool, &_actor_id).await?;
    let mut tx = pool.begin().await.map_err(|e| friendly_db_error("server", e))?;
    let due_date = Utc::now().naive_utc() + Duration::days(LOAN_DAYS);

    let book_id: String = sqlx::query_scalar(
        r#"
        UPDATE public.loans
        SET status = 'ACTIVE'::"LoanStatus", approved_at = NOW(), borrowed_at = NOW(), due_date = $2
        WHERE id = $1 AND status = 'PENDING_APPROVAL'::"LoanStatus"
        RETURNING book_id
        "#,
    )
    .bind(&id)
    .bind(due_date)
    .fetch_optional(&mut *tx)
    .await
    .map_err(|e| friendly_db_error("server", e))?
    .ok_or((StatusCode::BAD_REQUEST, "Loan not pending".to_string()))?;

    let updated = sqlx::query(
        r#"UPDATE public.books SET available_stock = available_stock - 1, updated_at = NOW() WHERE id = $1 AND available_stock > 0"#,
    )
    .bind(&book_id)
    .execute(&mut *tx)
    .await
    .map_err(|e| friendly_db_error("server", e))?;

    if updated.rows_affected() == 0 {
        return Err((StatusCode::BAD_REQUEST, "Book is out of stock".to_string()));
    }

    tx.commit().await.map_err(|e| friendly_db_error("server", e))?;
    let (actor_name, actor_email) = resolve_user_display(&pool, &_actor_id).await;
    let (borrower_name, book_title) = resolve_loan_info(&pool, &id).await;
    log_event(
        &pool,
        &actor_name,
        &actor_email,
        "ADMIN",
        "LOAN",
        "Setujui Peminjaman",
        &book_title,
        &format!("Peminjam: {borrower_name} | ID: {id}"),
    )
    .await;
    let _ = ws_tx.send(json!({ "type": "LOAN_APPROVED", "loan_id": id, "book_id": book_id }).to_string());
    Ok(Json(json!({ "ok": true })))
}

async fn reject_loan(
    State(pool): State<PgPool>,
    headers: HeaderMap,
    Extension(ws_tx): Extension<broadcast::Sender<String>>,
    Path(id): Path<String>,
    Json(input): Json<RejectLoanRequest>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let _actor_id = require_admin(&headers)?;
    ensure_not_demo_user(&pool, &_actor_id).await?;
    sqlx::query(
        r#"UPDATE public.loans SET status = 'REJECTED'::"LoanStatus", rejection_reason = $2 WHERE id = $1"#,
    )
    .bind(&id)
    .bind(input.reason)
    .execute(&pool)
    .await
    .map_err(|e| friendly_db_error("server", e))?;

    let _ = ws_tx.send(json!({ "type": "LOAN_REJECTED", "loan_id": id }).to_string());
    let (actor_name, actor_email) = resolve_user_display(&pool, &_actor_id).await;
    let (borrower_name, book_title) = resolve_loan_info(&pool, &id).await;
    log_event(
        &pool,
        &actor_name,
        &actor_email,
        "ADMIN",
        "LOAN",
        "Tolak Peminjaman",
        &book_title,
        &format!("Peminjam: {borrower_name} | ID: {id}"),
    )
    .await;
    Ok(Json(json!({ "ok": true })))
}

async fn return_loan(
    State(pool): State<PgPool>,
    headers: HeaderMap,
    Extension(ws_tx): Extension<broadcast::Sender<String>>,
    Path(id): Path<String>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let _actor_id = require_admin(&headers)?;
    ensure_not_demo_user(&pool, &_actor_id).await?;
    let mut tx = pool.begin().await.map_err(|e| friendly_db_error("server", e))?;

    let book_id: String = sqlx::query_scalar(
        r#"
        UPDATE public.loans
        SET status = 'RETURNED'::"LoanStatus", returned_at = NOW()
        WHERE id = $1 AND status::text IN ('ACTIVE', 'EXTENSION_REQUESTED')
        RETURNING book_id
        "#,
    )
    .bind(&id)
    .fetch_optional(&mut *tx)
    .await
    .map_err(|e| friendly_db_error("server", e))?
    .ok_or((StatusCode::BAD_REQUEST, "Loan is not active".to_string()))?;

    sqlx::query(
        r#"UPDATE public.books SET available_stock = LEAST(total_stock, available_stock + 1), updated_at = NOW() WHERE id = $1"#,
    )
    .bind(&book_id)
    .execute(&mut *tx)
    .await
    .map_err(|e| friendly_db_error("server", e))?;

    tx.commit().await.map_err(|e| friendly_db_error("server", e))?;
    let (actor_name, actor_email) = resolve_user_display(&pool, &_actor_id).await;
    let (borrower_name, book_title) = resolve_loan_info(&pool, &id).await;
    log_event(
        &pool,
        &actor_name,
        &actor_email,
        "ADMIN",
        "LOAN",
        "Pengembalian Buku",
        &book_title,
        &format!("Peminjam: {borrower_name} | ID: {id}"),
    )
    .await;
    let _ = ws_tx.send(json!({ "type": "LOAN_RETURNED", "loan_id": id, "book_id": book_id }).to_string());
    let waiting_users: Vec<WaitlistEntry> = sqlx::query_as::<_, WaitlistEntry>(
        r#"
        DELETE FROM public.waitlist
        WHERE book_id = $1
        RETURNING book_id, user_id, user_name, created_at
        "#,
    )
    .bind(&book_id)
    .fetch_all(&pool)
    .await
    .unwrap_or_default();
    for entry in waiting_users {
        let _ = ws_tx.send(
            json!({
                "type": "WAITLIST_AVAILABLE",
                "book_id": entry.book_id,
                "user_id": entry.user_id,
                "book_title": book_title,
            })
            .to_string(),
        );
    }
    Ok(Json(json!({ "ok": true })))
}

#[derive(Deserialize)]
struct UpdateUserRequest {
    name: Option<String>,
    email: Option<String>,
    role: Option<String>,
    is_active: Option<bool>,
    password: Option<String>,
}

async fn cancel_loan(
    State(pool): State<PgPool>,
    headers: HeaderMap,
    Extension(ws_tx): Extension<broadcast::Sender<String>>,
    Path(id): Path<String>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let (actor_id, _role) = require_auth(&headers)?;
    ensure_not_demo_user(&pool, &actor_id).await?;
    let (borrower_name, book_title) = resolve_loan_info(&pool, &id).await;
    let deleted = sqlx::query(
        r#"DELETE FROM public.loans WHERE id = $1 AND status = 'PENDING_APPROVAL'::"LoanStatus""#,
    )
    .bind(&id)
    .execute(&pool)
    .await
    .map_err(|e| friendly_db_error("server", e))?;

    if deleted.rows_affected() == 0 {
        return Err((StatusCode::BAD_REQUEST, "Only pending loans can be cancelled".to_string()));
    }

    log_event(
        &pool,
        &borrower_name,
        "",
        "MEMBER",
        "LOAN",
        "Batalkan Pengajuan",
        &book_title,
        &format!("ID: {id} dibatalkan oleh anggota"),
    )
    .await;
    let _ = ws_tx.send(json!({ "type": "LOAN_CANCELLED", "loan_id": id }).to_string());
    Ok(Json(json!({ "ok": true })))
}

async fn extend_loan(
    State(pool): State<PgPool>,
    headers: HeaderMap,
    Extension(ws_tx): Extension<broadcast::Sender<String>>,
    Path(id): Path<String>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let (actor_id, _role) = require_auth(&headers)?;
    ensure_not_demo_user(&pool, &actor_id).await?;
    let updated = sqlx::query(
        r#"
        UPDATE public.loans
        SET status = 'EXTENSION_REQUESTED'::"LoanStatus"
        WHERE id = $1 AND status = 'ACTIVE'::"LoanStatus" AND extension_count < 1
        "#,
    )
    .bind(&id)
    .execute(&pool)
    .await
    .map_err(|e| friendly_db_error("server", e))?;

    if updated.rows_affected() == 0 {
        return Err((StatusCode::BAD_REQUEST, "Loan cannot be extended".to_string()));
    }

    let (borrower_name, book_title) = resolve_loan_info(&pool, &id).await;
    log_event(
        &pool,
        &borrower_name,
        "",
        "MEMBER",
        "LOAN",
        "Ajukan Perpanjangan",
        &book_title,
        &format!("Perpanjangan +7 hari | ID: {id}"),
    )
    .await;
    let _ = ws_tx.send(json!({ "type": "LOAN_EXTEND_REQUESTED", "loan_id": id }).to_string());
    Ok(Json(json!({ "ok": true })))
}

async fn approve_renewal(
    State(pool): State<PgPool>,
    headers: HeaderMap,
    Extension(ws_tx): Extension<broadcast::Sender<String>>,
    Path(id): Path<String>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let actor_id = require_admin(&headers)?;
    ensure_not_demo_user(&pool, &actor_id).await?;
    let updated = sqlx::query(
        r#"
        UPDATE public.loans
        SET status = 'ACTIVE'::"LoanStatus",
            due_date = COALESCE(due_date, NOW()) + INTERVAL '7 days',
            extension_count = extension_count + 1
        WHERE id = $1 AND status = 'EXTENSION_REQUESTED'::"LoanStatus"
        "#,
    )
    .bind(&id)
    .execute(&pool)
    .await
    .map_err(|e| friendly_db_error("server", e))?;

    if updated.rows_affected() == 0 {
        return Err((StatusCode::BAD_REQUEST, "Renewal request not found".to_string()));
    }

    let (actor_name, actor_email) = resolve_user_display(&pool, &actor_id).await;
    let (borrower_name, book_title) = resolve_loan_info(&pool, &id).await;
    log_event(
        &pool,
        &actor_name,
        &actor_email,
        "ADMIN",
        "LOAN",
        "Setujui Perpanjangan",
        &book_title,
        &format!("Peminjam: {borrower_name} | Jatuh tempo +7 hari"),
    )
    .await;
    let _ = ws_tx.send(json!({ "type": "LOAN_RENEWAL_APPROVED", "loan_id": id }).to_string());
    Ok(Json(json!({ "ok": true })))
}

async fn reject_renewal(
    State(pool): State<PgPool>,
    headers: HeaderMap,
    Extension(ws_tx): Extension<broadcast::Sender<String>>,
    Path(id): Path<String>,
    Json(input): Json<RejectLoanRequest>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let actor_id = require_admin(&headers)?;
    ensure_not_demo_user(&pool, &actor_id).await?;
    sqlx::query(
        r#"
        UPDATE public.loans
        SET status = 'ACTIVE'::"LoanStatus",
            rejection_reason = $2
        WHERE id = $1 AND status = 'EXTENSION_REQUESTED'::"LoanStatus"
        "#,
    )
    .bind(&id)
    .bind(input.reason)
    .execute(&pool)
    .await
    .map_err(|e| friendly_db_error("server", e))?;

    let (actor_name, actor_email) = resolve_user_display(&pool, &actor_id).await;
    let (borrower_name, book_title) = resolve_loan_info(&pool, &id).await;
    log_event(
        &pool,
        &actor_name,
        &actor_email,
        "ADMIN",
        "LOAN",
        "Tolak Perpanjangan",
        &book_title,
        &format!("Peminjam: {borrower_name} | Pengajuan perpanjangan ditolak"),
    )
    .await;
    let _ = ws_tx.send(json!({ "type": "LOAN_RENEWAL_REJECTED", "loan_id": id }).to_string());
    Ok(Json(json!({ "ok": true })))
}

#[derive(Deserialize)]
struct UpdateMyProfileRequest {
    name: Option<String>,
    email: String,
    current_password: Option<String>,
    new_password: Option<String>,
}

async fn update_my_profile(
    State(pool): State<PgPool>,
    headers: HeaderMap,
    Json(input): Json<UpdateMyProfileRequest>,
) -> Result<Json<User>, (StatusCode, String)> {
    let (user_id, role) = require_auth(&headers)?;
    let row = sqlx::query_as::<_, (String, String, Option<String>)>(
        r#"SELECT email, name, password_hash FROM public.users WHERE id = $1"#,
    )
    .bind(&user_id)
    .fetch_optional(&pool)
    .await
    .map_err(|e| friendly_db_error("server", e))?
    .ok_or((StatusCode::NOT_FOUND, "User not found".to_string()))?;

    let current_email = row.0.to_lowercase();
    if current_email == "admin@pustakaflow.id" || current_email == "anggota@pustakaflow.id" {
        return Err((
            StatusCode::FORBIDDEN,
            "Akun demo tidak dapat mengubah profil atau kata sandi.".to_string(),
        ));
    }

    if input.email.trim().to_lowercase() != current_email {
        return Err((StatusCode::BAD_REQUEST, "Email verifikasi tidak cocok.".to_string()));
    }

    let mut next_hash: Option<String> = None;
    if let Some(new_pw) = input.new_password.as_deref().map(str::trim).filter(|p| !p.is_empty()) {
        if new_pw.len() < 6 {
            return Err((StatusCode::BAD_REQUEST, "Kata sandi baru minimal 6 karakter.".to_string()));
        }
        let old_pw = input.current_password.as_deref().unwrap_or("");
        if old_pw.is_empty() {
            return Err((StatusCode::BAD_REQUEST, "Masukkan kata sandi lama terlebih dahulu.".to_string()));
        }
        if let Some(stored) = row.2.as_deref() {
            if !stored.is_empty() && !verify_password(old_pw, stored).0 {
                return Err((StatusCode::UNAUTHORIZED, "Kata sandi lama salah.".to_string()));
            }
        }
        next_hash = Some(hash_password(new_pw));
    }

    let next_name = input
        .name
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToString::to_string);

    let updated = sqlx::query_as::<_, User>(
        r#"
        UPDATE public.users
        SET name = COALESCE($2, name),
            password_hash = COALESCE($3, password_hash),
            updated_at = NOW()
        WHERE id = $1
        RETURNING id, name, email, role::text, member_code, is_active, created_at
        "#,
    )
    .bind(&user_id)
    .bind(next_name)
    .bind(next_hash)
    .fetch_one(&pool)
    .await
    .map_err(|e| friendly_db_error("request", e))?;

    log_event(
        &pool,
        &updated.name,
        &updated.email,
        &role,
        "USER",
        "Perbarui Profil",
        &updated.name,
        "Perubahan profil mandiri",
    )
    .await;

    Ok(Json(updated))
}

async fn update_user(
    State(pool): State<PgPool>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(input): Json<UpdateUserRequest>,
) -> Result<Json<User>, (StatusCode, String)> {
    let actor_id = require_admin(&headers)?;
    ensure_not_demo_user(&pool, &actor_id).await?;
    let pw_hash = input.password.as_deref().filter(|p| !p.trim().is_empty()).map(hash_password);
    let user = sqlx::query_as::<_, User>(
        r#"
        UPDATE public.users
        SET name = COALESCE($2, name),
            email = COALESCE($3, email),
            role = CASE WHEN $4::text IS NULL THEN role ELSE $4::"UserRole" END,
            is_active = COALESCE($5, is_active),
            password_hash = COALESCE($6, password_hash),
            updated_at = NOW()
        WHERE id = $1
        RETURNING id, name, email, role::text, member_code, is_active, created_at
        "#,
    )
    .bind(&id)
    .bind(input.name.map(|s| s.trim().to_string()))
    .bind(input.email.map(|s| s.trim().to_lowercase()))
    .bind(input.role)
    .bind(input.is_active)
    .bind(pw_hash)
    .fetch_optional(&pool)
    .await
    .map_err(|e| friendly_db_error("request", e))?
    .ok_or((StatusCode::NOT_FOUND, "User not found".to_string()))?;

    let (actor_name, actor_email) = resolve_user_display(&pool, &actor_id).await;
    log_event(
        &pool,
        &actor_name,
        &actor_email,
        "ADMIN",
        "USER",
        "Ubah Pengguna",
        &user.name,
        &format!("Email: {} | Kode: {}", user.email, user.member_code),
    )
    .await;
    Ok(Json(user))
}

async fn delete_user(
    State(pool): State<PgPool>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let actor_id = require_admin(&headers)?;
    ensure_not_demo_user(&pool, &actor_id).await?;

    if id == actor_id {
        return Err((
            StatusCode::BAD_REQUEST,
            "Tidak dapat menghapus akun yang sedang digunakan.".to_string(),
        ));
    }

    let target: (String, String, String) = sqlx::query_as(
        r#"SELECT name, email, member_code FROM public.users WHERE id = $1"#,
    )
    .bind(&id)
    .fetch_optional(&pool)
    .await
    .map_err(|e| friendly_db_error("server", e))?
    .ok_or((StatusCode::NOT_FOUND, "Pengguna tidak ditemukan.".to_string()))?;

    if is_demo_email(&target.1) {
        return Err((
            StatusCode::FORBIDDEN,
            "Akun demo tidak dapat dihapus.".to_string(),
        ));
    }

    let mut tx = pool
        .begin()
        .await
        .map_err(|e| friendly_db_error("server", e))?;

    // Restore stock for any active or extension-requested loans held by this user
    let borrowed_books: Vec<String> = sqlx::query_scalar(
        r#"
        SELECT book_id FROM public.loans
        WHERE user_id = $1 AND status::text IN ('ACTIVE', 'EXTENSION_REQUESTED')
        "#,
    )
    .bind(&id)
    .fetch_all(&mut *tx)
    .await
    .map_err(|e| friendly_db_error("server", e))?;

    for book_id in borrowed_books {
        sqlx::query(
            r#"UPDATE public.books SET available_stock = LEAST(total_stock, available_stock + 1), updated_at = NOW() WHERE id = $1"#,
        )
        .bind(book_id)
        .execute(&mut *tx)
        .await
        .map_err(|e| friendly_db_error("server", e))?;
    }

    sqlx::query(r#"DELETE FROM public.loans WHERE user_id = $1"#)
        .bind(&id)
        .execute(&mut *tx)
        .await
        .map_err(|e| friendly_db_error("server", e))?;

    sqlx::query(r#"DELETE FROM public.waitlist WHERE user_id = $1"#)
        .bind(&id)
        .execute(&mut *tx)
        .await
        .map_err(|e| friendly_db_error("server", e))?;

    sqlx::query(r#"DELETE FROM public.users WHERE id = $1"#)
        .bind(&id)
        .execute(&mut *tx)
        .await
        .map_err(|e| friendly_db_error("server", e))?;

    tx.commit()
        .await
        .map_err(|e| friendly_db_error("server", e))?;

    let (actor_name, actor_email) = resolve_user_display(&pool, &actor_id).await;
    log_event(
        &pool,
        &actor_name,
        &actor_email,
        "ADMIN",
        "USER",
        "Hapus Pengguna",
        &target.0,
        &format!("Email: {} | Kode: {} (stok pinjaman aktif dikembalikan)", target.1, target.2),
    )
    .await;

    Ok(Json(json!({ "ok": true })))
}

async fn list_users(
    State(pool): State<PgPool>,
    headers: HeaderMap,
) -> Result<Json<Vec<User>>, (StatusCode, String)> {
    let actor_id = require_admin(&headers)?;
    let requester_is_demo = is_demo_user_id(&pool, &actor_id).await;
    let mut users = sqlx::query_as::<_, User>(
        r#"SELECT id, name, email, role::text, member_code, is_active, created_at FROM public.users ORDER BY created_at DESC"#,
    )
    .persistent(false)
    .fetch_all(&pool)
    .await
    .map_err(|e| friendly_db_error("list_users", e))?;

    if requester_is_demo {
        for u in &mut users {
            if !is_demo_email(&u.email) {
                u.email = MASKED_EMAIL.to_string();
            }
        }
    }

    Ok(Json(users))
}

async fn resolve_user_display(pool: &PgPool, user_id: &str) -> (String, String) {
    sqlx::query_as::<_, (String, String)>(
        r#"SELECT name, email FROM public.users WHERE id = $1"#,
    )
    .bind(user_id)
    .fetch_optional(pool)
    .await
    .ok()
    .flatten()
    .unwrap_or_else(|| (user_id.to_string(), String::new()))
}

async fn resolve_book_title(pool: &PgPool, book_id: &str) -> String {
    sqlx::query_scalar::<_, String>(r#"SELECT title FROM public.books WHERE id = $1"#)
        .bind(book_id)
        .fetch_optional(pool)
        .await
        .ok()
        .flatten()
        .unwrap_or_else(|| book_id.to_string())
}

async fn resolve_loan_info(pool: &PgPool, loan_id: &str) -> (String, String) {
    let row = sqlx::query_as::<_, (String, String)>(
        r#"
        SELECT l.user_name, COALESCE(b.title, l.book_id)
        FROM public.loans l
        LEFT JOIN public.books b ON b.id = l.book_id
        WHERE l.id = $1
        "#,
    )
    .bind(loan_id)
    .fetch_optional(pool)
    .await
    .ok()
    .flatten();
    row.unwrap_or_else(|| ("Anggota".to_string(), loan_id.to_string()))
}

async fn log_event(
    pool: &PgPool,
    actor_name: &str,
    actor_email: &str,
    actor_role: &str,
    category: &str,
    action: &str,
    target: &str,
    details: &str,
) {
    let id = format!("log-{}", Uuid::new_v4().simple());
    let _ = sqlx::query(
        r#"
        INSERT INTO public.activity_logs
            (id, timestamp, actor_name, actor_email, actor_role, category, action, target, details)
        VALUES ($1, NOW(), $2, $3, $4, $5::"ActivityCategory", $6, $7, $8)
        "#,
    )
    .bind(id)
    .bind(actor_name)
    .bind(actor_email)
    .bind(actor_role)
    .bind(category)
    .bind(action)
    .bind(target)
    .bind(details)
    .execute(pool)
    .await;
}

async fn list_logs(
    State(pool): State<PgPool>,
    headers: HeaderMap,
) -> Result<Json<Vec<ActivityLog>>, (StatusCode, String)> {
    let actor_id = require_admin(&headers)?;
    let requester_is_demo = is_demo_user_id(&pool, &actor_id).await;
    if requester_is_demo {
        let now = Utc::now().naive_utc();
        let sample_logs = vec![
            ActivityLog {
                id: "proto-log-1".to_string(),
                timestamp: now - Duration::minutes(12),
                actor_name: "Admin Prototype".to_string(),
                actor_email: MASKED_EMAIL.to_string(),
                actor_role: "ADMIN".to_string(),
                category: "BOOK".to_string(),
                action: "[PROTOTYPE] Tambah Buku".to_string(),
                target: "Contoh Buku Koleksi A".to_string(),
                details: "Data contoh untuk tampilan pratinjau mode demo (bukan log asli).".to_string(),
            },
            ActivityLog {
                id: "proto-log-2".to_string(),
                timestamp: now - Duration::hours(1),
                actor_name: "Anggota Prototype".to_string(),
                actor_email: MASKED_EMAIL.to_string(),
                actor_role: "MEMBER".to_string(),
                category: "LOAN".to_string(),
                action: "[PROTOTYPE] Pengajuan Peminjaman".to_string(),
                target: "Contoh Buku Koleksi B".to_string(),
                details: "Data contoh untuk tampilan pratinjau mode demo (bukan log asli).".to_string(),
            },
            ActivityLog {
                id: "proto-log-3".to_string(),
                timestamp: now - Duration::hours(3),
                actor_name: "Sistem Prototype".to_string(),
                actor_email: MASKED_EMAIL.to_string(),
                actor_role: "ADMIN".to_string(),
                category: "SYSTEM".to_string(),
                action: "[PROTOTYPE] Sinkronisasi Katalog".to_string(),
                target: "Katalog PustakaFlow".to_string(),
                details: "Data contoh untuk tampilan pratinjau mode demo (bukan log asli).".to_string(),
            },
        ];
        return Ok(Json(sample_logs));
    }

    let logs = sqlx::query_as::<_, ActivityLog>(
        r#"SELECT id, timestamp, actor_name, actor_email, actor_role, category::text, action, target, details FROM public.activity_logs ORDER BY timestamp DESC LIMIT 200"#,
    )
    .persistent(false)
    .fetch_all(&pool)
    .await
    .map_err(|e| friendly_db_error("list_logs", e))?;

    Ok(Json(logs))
}

#[derive(Deserialize)]
struct UpdateFineRequest {
    fine_per_day: i64,
}

async fn get_fine_setting(State(pool): State<PgPool>) -> Result<Json<Value>, (StatusCode, String)> {
    let fine: i64 = sqlx::query_scalar(
        r#"SELECT fine_per_day FROM public.app_settings WHERE id = 'default'"#,
    )
    .fetch_optional(&pool)
    .await
    .map_err(|e| friendly_db_error("server", e))?
    .unwrap_or(2000);
    Ok(Json(json!({ "fine_per_day": fine })))
}

#[derive(Clone, serde::Serialize, Deserialize, sqlx::FromRow)]
struct WaitlistEntry {
    book_id: String,
    user_id: String,
    user_name: String,
    created_at: chrono::NaiveDateTime,
}

#[derive(Deserialize)]
struct JoinWaitlistRequest {
    book_id: String,
    user_name: Option<String>,
}

async fn list_waitlist(
    State(pool): State<PgPool>,
) -> Result<Json<Vec<WaitlistEntry>>, (StatusCode, String)> {
    let list = sqlx::query_as::<_, WaitlistEntry>(
        r#"
        SELECT book_id, user_id, user_name, created_at
        FROM public.waitlist
        ORDER BY created_at DESC
        "#,
    )
    .persistent(false)
    .fetch_all(&pool)
    .await
    .map_err(|e| friendly_db_error("server", e))?;
    Ok(Json(list))
}

async fn join_waitlist(
    State(pool): State<PgPool>,
    headers: HeaderMap,
    Json(input): Json<JoinWaitlistRequest>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let (user_id, _role) = require_auth(&headers)?;
    ensure_not_demo_user(&pool, &user_id).await?;
    let (resolved_name, _) = resolve_user_display(&pool, &user_id).await;
    let user_name = input
        .user_name
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or(&resolved_name)
        .to_string();
    let id = format!("wl-{}", Uuid::new_v4().simple());

    sqlx::query(
        r#"
        INSERT INTO public.waitlist (id, book_id, user_id, user_name, created_at)
        VALUES ($1, $2, $3, $4, NOW())
        ON CONFLICT (book_id, user_id) DO NOTHING
        "#,
    )
    .bind(id)
    .bind(input.book_id.trim())
    .bind(user_id)
    .bind(user_name)
    .execute(&pool)
    .await
    .map_err(|e| friendly_db_error("request", e))?;

    Ok(Json(json!({ "ok": true })))
}

async fn update_fine_setting(
    State(pool): State<PgPool>,
    headers: HeaderMap,
    Extension(ws_tx): Extension<broadcast::Sender<String>>,
    Json(input): Json<UpdateFineRequest>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let _actor_id = require_admin(&headers)?;
    ensure_not_demo_user(&pool, &_actor_id).await?;
    let val = input.fine_per_day.max(0);
    sqlx::query(
        r#"
        INSERT INTO public.app_settings (id, fine_per_day, updated_at)
        VALUES ('default', $1, NOW())
        ON CONFLICT (id) DO UPDATE SET fine_per_day = EXCLUDED.fine_per_day, updated_at = NOW()
        "#,
    )
    .bind(val)
    .execute(&pool)
    .await
    .map_err(|e| friendly_db_error("server", e))?;

    let _ = ws_tx.send(json!({ "type": "FINE_UPDATED", "fine_per_day": val }).to_string());
    Ok(Json(json!({ "fine_per_day": val })))
}

async fn ensure_demo_accounts(pool: &PgPool) {
    let accounts = [
        (
            "usr-admin-demo",
            "Administrator PustakaFlow",
            "admin@pustakaflow.id",
            "Admin123!",
            "ADMIN",
            "ADM-2026-0001",
        ),
        (
            "usr-anggota-demo",
            "Anggota Demo",
            "anggota@pustakaflow.id",
            "Anggota123!",
            "MEMBER",
            "AGT-2026-0001",
        ),
    ];

    for (id, name, email, raw_pw, role, member_code) in accounts {
        let existing: Option<(String, Option<String>)> = sqlx::query_as(
            r#"SELECT id, password_hash FROM public.users WHERE lower(email) = $1"#,
        )
        .bind(email)
        .fetch_optional(pool)
        .await
        .ok()
        .flatten();

        match existing {
            Some((existing_id, pw_opt)) => {
                if pw_opt.as_deref().unwrap_or("").trim().is_empty() {
                    let hash = hash_password(raw_pw);
                    let _ = sqlx::query(
                        r#"UPDATE public.users SET password_hash = $2, updated_at = NOW() WHERE id = $1"#,
                    )
                    .bind(existing_id)
                    .bind(hash)
                    .execute(pool)
                    .await;
                }
            }
            None => {
                let hash = hash_password(raw_pw);
                let _ = sqlx::query(
                    r#"
                    INSERT INTO public.users (id, name, email, email_verified, password_hash, role, member_code, is_active, updated_at)
                    VALUES ($1, $2, $3, true, $4, $5::"UserRole", $6, true, NOW())
                    ON CONFLICT (email) DO NOTHING
                    "#,
                )
                .bind(id)
                .bind(name)
                .bind(email)
                .bind(hash)
                .bind(role)
                .bind(member_code)
                .execute(pool)
                .await;
            }
        }
    }
}

async fn ensure_schema_tables(pool: &PgPool) {
    let _ = sqlx::query(
        r#"
        CREATE TABLE IF NOT EXISTS public.app_settings (
            id TEXT PRIMARY KEY DEFAULT 'default',
            fine_per_day BIGINT NOT NULL DEFAULT 2000 CHECK (fine_per_day >= 0),
            updated_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW()
        )
        "#,
    )
    .execute(pool)
    .await;
    let _ = sqlx::query(
        r#"
        INSERT INTO public.app_settings (id, fine_per_day)
        VALUES ('default', 2000)
        ON CONFLICT (id) DO NOTHING
        "#,
    )
    .execute(pool)
    .await;
    let _ = sqlx::query(
        r#"
        CREATE TABLE IF NOT EXISTS public.waitlist (
            id TEXT PRIMARY KEY,
            book_id TEXT NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
            user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
            user_name TEXT NOT NULL,
            created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
            UNIQUE (book_id, user_id)
        )
        "#,
    )
    .execute(pool)
    .await;
    let _ = sqlx::query(
        r#"CREATE INDEX IF NOT EXISTS idx_waitlist_book_id ON public.waitlist (book_id)"#,
    )
    .execute(pool)
    .await;
}

async fn ws_handler(
    ws: WebSocketUpgrade,
    Extension(tx): Extension<broadcast::Sender<String>>,
) -> impl IntoResponse {
    ws.on_upgrade(move |socket| handle_socket(socket, tx.subscribe()))
}

async fn handle_socket(mut socket: WebSocket, mut rx: broadcast::Receiver<String>) {
    while let Ok(msg) = rx.recv().await {
        if socket.send(Message::Text(msg)).await.is_err() {
            break;
        }
    }
}

#[tokio::main]
async fn main() {
    dotenvy::dotenv().ok();
    let pool = db::connect_db().await.expect("Failed to connect to PostgreSQL");
    ensure_schema_tables(&pool).await;
    ensure_demo_accounts(&pool).await;
    let (ws_tx, _) = broadcast::channel::<String>(32);

    let origins_raw = env::var("FRONTEND_ORIGIN").unwrap_or_else(|_| "http://localhost:3000".to_string());
    let origins: Vec<HeaderValue> = origins_raw
        .split(',')
        .filter_map(|s| s.trim().parse::<HeaderValue>().ok())
        .collect();
    let cors = if origins.is_empty() {
        CorsLayer::new()
            .allow_origin("http://localhost:3000".parse::<HeaderValue>().unwrap())
            .allow_methods([Method::GET, Method::POST, Method::PATCH, Method::DELETE, Method::OPTIONS])
            .allow_headers([header::CONTENT_TYPE, header::AUTHORIZATION])
    } else {
        CorsLayer::new()
            .allow_origin(origins)
            .allow_methods([Method::GET, Method::POST, Method::PATCH, Method::DELETE, Method::OPTIONS])
            .allow_headers([header::CONTENT_TYPE, header::AUTHORIZATION])
    };

    let app = Router::new()
        .route("/api/health", get(health))
        .route("/api/ws", get(ws_handler))
        .route("/api/settings/fine", get(get_fine_setting).patch(update_fine_setting))
        .route("/api/waitlist", get(list_waitlist).post(join_waitlist))
        .route("/api/auth/login", post(login))
        .route("/api/auth/register", post(register))
        .route("/api/auth/me", patch(update_my_profile))
        .route("/api/books", get(list_books).post(create_book))
        .route("/api/books/:id", get(get_book).patch(update_book).delete(delete_book))
        .route("/api/loans", get(list_loans).post(request_loan))
        .route("/api/loans/:id", axum::routing::delete(cancel_loan))
        .route("/api/loans/:id/approve", patch(approve_loan))
        .route("/api/loans/:id/reject", patch(reject_loan))
        .route("/api/loans/:id/return", patch(return_loan))
        .route("/api/loans/:id/extend", patch(extend_loan))
        .route("/api/loans/:id/approve-renewal", patch(approve_renewal))
        .route("/api/loans/:id/reject-renewal", patch(reject_renewal))
        .route("/api/users", get(list_users))
        .route("/api/users/:id", patch(update_user).delete(delete_user))
        .route("/api/activity-logs", get(list_logs))
        .layer(Extension(ws_tx))
        .layer(CompressionLayer::new())
        .layer(cors)
        .with_state(pool);

    let port = env::var("PORT").unwrap_or_else(|_| "4000".to_string());
    let addr = format!("0.0.0.0:{port}");
    println!("PustakaFlow Rust API running on http://{addr}");

    let listener = tokio::net::TcpListener::bind(&addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
