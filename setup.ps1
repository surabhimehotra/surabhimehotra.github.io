param(
    [Parameter(Mandatory = $true)]
    [ValidatePattern('^[a-z0-9]+$')]
    [string]$ProjectId,

    [ValidatePattern('^[a-z0-9_-]+$')]
    [string]$Dataset = 'production',

    [switch]$DeployVercel
)

$ErrorActionPreference = 'Stop'

function Confirm-Command {
    if ($LASTEXITCODE -ne 0) {
        throw "The previous command failed with exit code $LASTEXITCODE."
    }
}

Push-Location $PSScriptRoot
try {
    $env:SANITY_STUDIO_PROJECT_ID = $ProjectId
    $env:SANITY_STUDIO_DATASET = $Dataset
    npm.cmd ci --no-audit --no-fund
    Confirm-Command
    npm.cmd --prefix studio ci --no-audit --no-fund
    Confirm-Command
    npm.cmd run build
    Confirm-Command

    Push-Location studio
    try {
        & ./node_modules/.bin/sanity.cmd login
        Confirm-Command
        & ./node_modules/.bin/sanity.cmd dataset import seed.ndjson $Dataset --missing
        Confirm-Command
    } finally {
        Pop-Location
    }

    if ($DeployVercel) {
        npx.cmd vercel deploy --prod --build-env "SANITY_STUDIO_PROJECT_ID=$ProjectId" --build-env "SANITY_STUDIO_DATASET=$Dataset" --env "SANITY_STUDIO_PROJECT_ID=$ProjectId" --env "SANITY_STUDIO_DATASET=$Dataset"
        Confirm-Command
    }
} finally {
    Pop-Location
}
