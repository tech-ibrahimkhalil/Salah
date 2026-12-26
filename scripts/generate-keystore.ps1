# Generate a permanent Android release keystore for Salah (APK & Play Store AAB)
# Run from PowerShell: .\scripts\generate-keystore.ps1

param(
  [string]$KeystoreFile = "salah-release.keystore",
  [string]$Alias = "salah-release",
  [int]$ValidityDays = 10000
)

$ErrorActionPreference = "Stop"

if (-not (Get-Command keytool -ErrorAction SilentlyContinue)) {
  Write-Error "keytool not found. Install JDK 17 (Temurin) and ensure its bin folder is in PATH."
  exit 1
}

if (Test-Path $KeystoreFile) {
  Write-Host "WARNING: $KeystoreFile already exists! Move or rename it before generating a new one." -ForegroundColor Yellow
  exit 1
}

$storePass = Read-Host "Enter a strong KEYSTORE_PASSWORD (save it safely!)"
$keyPass = Read-Host "Enter KEY_PASSWORD (press Enter to reuse KEYSTORE_PASSWORD)"
if ([string]::IsNullOrWhiteSpace($keyPass)) {
  $keyPass = $storePass
}

Write-Host "`nGenerating $KeystoreFile ..." -ForegroundColor Cyan
keytool -genkeypair -v `
  -storetype PKCS12 `
  -keystore $KeystoreFile `
  -alias $Alias `
  -keyalg RSA `
  -keysize 2048 `
  -validity $ValidityDays `
  -storepass $storePass `
  -keypass $keyPass `
  -dname "CN=Salah App, OU=Mobile, O=Engr Ibrahim Khalil, L=Dhaka, S=Dhaka, C=BD"

if ($LASTEXITCODE -ne 0) {
  Write-Error "keytool failed."
  exit 1
}

$b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Path $KeystoreFile)))
$b64File = "$KeystoreFile.base64.txt"
Set-Content -Path $b64File -Value $b64 -NoNewline

Write-Host "`nDONE!" -ForegroundColor Green
Write-Host "1. Back up '$KeystoreFile' and your passwords somewhere SAFE (NEVER commit to Git)."
Write-Host "2. Open GitHub Repo -> Settings -> Secrets and variables -> Actions -> New repository secret:"
Write-Host "   - ANDROID_KEYSTORE_BASE64  = contents of $b64File"
Write-Host "   - KEYSTORE_PASSWORD        = (the password you entered)"
Write-Host "   - KEY_ALIAS                = $Alias"
Write-Host "   - KEY_PASSWORD             = (your key password)"
Write-Host "3. Delete '$b64File' after pasting into GitHub Secrets."
Write-Host "Every future GitHub release APK and Play Store .aab will now be permanently signed!" -ForegroundColor Cyan
