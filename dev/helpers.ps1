# CodeAlpha Internship, Task 1: E-commerce Store
# File:   dev/helpers.ps1
# Author: YourboyGeoff
#
# Helpers for testing the API from PowerShell. Load them in any new terminal with:
#   . .\dev\helpers.ps1

function Call-Api {
  param(
    [string]$Method,
    [string]$Path,
    [string]$Body = $null,
    [string]$Token = $null
  )
  $headers = @{}
  if ($Token) { $headers["Authorization"] = "Bearer $Token" }
  $params = @{ Method = $Method; Uri = "http://localhost:3000$Path"; Headers = $headers; UseBasicParsing = $true }
  if ($Body) { $params.Body = $Body; $params.ContentType = "application/json" }

  try {
    $r = Invoke-WebRequest @params
    Write-Host "STATUS: $($r.StatusCode)" -ForegroundColor Green
    $r.Content
  } catch {
    $code = [int]$_.Exception.Response.StatusCode
    Write-Host "STATUS: $code" -ForegroundColor Yellow
    $msg = $_.ErrorDetails.Message
    if (-not $msg -and $_.Exception.Response) {
      try { $msg = (New-Object IO.StreamReader($_.Exception.Response.GetResponseStream())).ReadToEnd() } catch {}
    }
    $msg
  }
}

function Get-ApiToken {
  param([string]$Email, [string]$Password)
  $body = @{ email = $Email; password = $Password } | ConvertTo-Json
  (Invoke-RestMethod -Method Post -Uri "http://localhost:3000/api/auth/login" -ContentType "application/json" -Body $body).token
}
