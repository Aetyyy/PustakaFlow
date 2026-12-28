param(
  [string]$BaseUrl = "http://localhost:4000"
)

$ErrorActionPreference = "Stop"
$passed = 0
$failed = 0

function Test-Endpoint {
  param([string]$Name, [scriptblock]$Check)
  try {
    & $Check
    Write-Host "[PASS] $Name" -ForegroundColor Green
    $script:passed++
  } catch {
    Write-Host "[FAIL] $Name -> $($_.Exception.Message)" -ForegroundColor Red
    $script:failed++
  }
}

Test-Endpoint "GET /api/health returns ok" {
  $res = Invoke-RestMethod "$BaseUrl/api/health"
  if ($res.status -ne "ok") { throw "Unexpected status: $($res.status)" }
}

Test-Endpoint "GET /api/books?limit=2 returns array" {
  $res = Invoke-RestMethod "$BaseUrl/api/books?limit=2"
  if (-not $res -or $res.Count -lt 1) { throw "No books returned" }
}

Test-Endpoint "GET /api/settings/fine returns fine_per_day" {
  $res = Invoke-RestMethod "$BaseUrl/api/settings/fine"
  if ($null -eq $res.fine_per_day) { throw "Missing fine_per_day" }
}

Test-Endpoint "GET /api/waitlist returns array" {
  $res = Invoke-RestMethod "$BaseUrl/api/waitlist"
  if ($null -eq $res) { throw "Null waitlist response" }
}

Test-Endpoint "PATCH /api/settings/fine rejects unauthenticated request (401)" {
  try {
    Invoke-WebRequest -Method PATCH -Uri "$BaseUrl/api/settings/fine" -ContentType "application/json" -Body '{"fine_per_day":1000}' -UseBasicParsing | Out-Null
    throw "Expected 401 Unauthorized"
  } catch {
    if ($_.Exception.Response.StatusCode.value__ -ne 401) { throw $_ }
  }
}

Test-Endpoint "POST /api/waitlist rejects unauthenticated request (401)" {
  try {
    Invoke-WebRequest -Method POST -Uri "$BaseUrl/api/waitlist" -ContentType "application/json" -Body '{"book_id":"book-1"}' -UseBasicParsing | Out-Null
    throw "Expected 401 Unauthorized"
  } catch {
    if ($_.Exception.Response.StatusCode.value__ -ne 401) { throw $_ }
  }
}

Test-Endpoint "POST /api/auth/login (demo admin) returns signed token" {
  $body = '{"email":"admin@pustakaflow.id","password":"Admin123!"}'
  $res = Invoke-RestMethod -Method POST -Uri "$BaseUrl/api/auth/login" -ContentType "application/json" -Body $body
  if (-not $res.token) { throw "Missing token in login response" }
}

Test-Endpoint "POST /api/auth/login (demo anggota) returns signed token" {
  $body = '{"email":"anggota@pustakaflow.id","password":"Anggota123!"}'
  $res = Invoke-RestMethod -Method POST -Uri "$BaseUrl/api/auth/login" -ContentType "application/json" -Body $body
  if (-not $res.token) { throw "Missing token in login response" }
}

Test-Endpoint "Demo admin cannot mutate settings (403)" {
  $body = '{"email":"admin@pustakaflow.id","password":"Admin123!"}'
  $login = Invoke-RestMethod -Method POST -Uri "$BaseUrl/api/auth/login" -ContentType "application/json" -Body $body
  $headers = @{ Authorization = "Bearer $($login.token)" }
  try {
    Invoke-WebRequest -Method PATCH -Uri "$BaseUrl/api/settings/fine" -Headers $headers -ContentType "application/json" -Body '{"fine_per_day":1000}' -UseBasicParsing | Out-Null
    throw "Expected 403 Forbidden for demo admin"
  } catch {
    if ($_.Exception.Response.StatusCode.value__ -ne 403) { throw $_ }
  }
}

Test-Endpoint "GET /api/users rejects unauthenticated request (401)" {
  try {
    Invoke-WebRequest -Method GET -Uri "$BaseUrl/api/users" -UseBasicParsing | Out-Null
    throw "Expected 401 Unauthorized"
  } catch {
    if ($_.Exception.Response.StatusCode.value__ -ne 401) { throw $_ }
  }
}

Test-Endpoint "GET /api/activity-logs rejects demo member (403)" {
  $body = '{"email":"anggota@pustakaflow.id","password":"Anggota123!"}'
  $login = Invoke-RestMethod -Method POST -Uri "$BaseUrl/api/auth/login" -ContentType "application/json" -Body $body
  $headers = @{ Authorization = "Bearer $($login.token)" }
  try {
    Invoke-WebRequest -Method GET -Uri "$BaseUrl/api/activity-logs" -Headers $headers -UseBasicParsing | Out-Null
    throw "Expected 403 Forbidden for member"
  } catch {
    if ($_.Exception.Response.StatusCode.value__ -ne 403) { throw $_ }
  }
}

Test-Endpoint "GET /api/activity-logs returns prototype logs for demo admin" {
  $body = '{"email":"admin@pustakaflow.id","password":"Admin123!"}'
  $login = Invoke-RestMethod -Method POST -Uri "$BaseUrl/api/auth/login" -ContentType "application/json" -Body $body
  $headers = @{ Authorization = "Bearer $($login.token)" }
  $logs = Invoke-RestMethod -Method GET -Uri "$BaseUrl/api/activity-logs" -Headers $headers
  if (-not $logs -or $logs[0].id -notlike "proto-log-*") { throw "Expected prototype logs for demo admin" }
}

Test-Endpoint "GET /api/loans rejects unauthenticated request (401)" {
  try {
    Invoke-WebRequest -Method GET -Uri "$BaseUrl/api/loans" -UseBasicParsing | Out-Null
    throw "Expected 401 Unauthorized"
  } catch {
    if ($_.Exception.Response.StatusCode.value__ -ne 401) { throw $_ }
  }
}

Test-Endpoint "GET /api/loans returns prototype loans for demo admin" {
  $body = '{"email":"admin@pustakaflow.id","password":"Admin123!"}'
  $login = Invoke-RestMethod -Method POST -Uri "$BaseUrl/api/auth/login" -ContentType "application/json" -Body $body
  $headers = @{ Authorization = "Bearer $($login.token)" }
  $loans = Invoke-RestMethod -Method GET -Uri "$BaseUrl/api/loans" -Headers $headers
  if (-not $loans -or $loans[0].id -notlike "proto-loan-*") { throw "Expected prototype loans for demo admin" }
}

Write-Host "`nSummary: $passed passed, $failed failed."
if ($failed -gt 0) { exit 1 }
