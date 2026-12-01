# Deploy

The app is deployed to [Firebase App Hosting](https://firebase.google.com/docs/app-hosting) by the [Deploy workflow](.github/workflows/deploy.yml):

1. On every push to `main`, every pull request into `main` (or a manual run from the **Actions** tab), the `ci` job (check name: **Test and build**) installs dependencies, runs the unit tests and builds the app.
2. If `ci` succeeds and the run is on `main`, the `deploy` job authenticates to Google Cloud with Workload Identity Federation (no service account keys) and runs:

   ```bash
   firebase apphosting:rollouts:create <BACKEND_ID> --git-commit <SHA> --force
   ```

   App Hosting then builds that exact commit from the connected GitHub repository, using [`apphosting.yaml`](apphosting.yaml). The job waits for the rollout and fails if it fails. Deploys never run in parallel, and a running deploy is never cancelled.

A pull request, or a manual run on a branch other than `main`, only runs `ci`.

`main` is protected by the **protect-main** ruleset (Settings → Rules → Rulesets): changes land only through a pull request, and the **Test and build** check must pass before it can merge. Force pushes and deleting `main` are blocked.

## GitHub repository variables

Add these under **Settings → Secrets and variables → Actions → Variables**. None of them is a credential, so no GitHub secrets are needed.

| Variable                         | Example                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------ |
| `FIREBASE_PROJECT_ID`            | `my-project-id`                                                                      |
| `FIREBASE_BACKEND_ID`            | `my-backend`                                                                         |
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | `projects/123456789/locations/global/workloadIdentityPools/github/providers/my-repo` |
| `GCP_SERVICE_ACCOUNT`            | `github-deployer@my-project-id.iam.gserviceaccount.com`                              |

## Workload Identity Federation setup

Prerequisites: the App Hosting backend already exists and is connected to this GitHub repository, and you have the [gcloud CLI](https://cloud.google.com/sdk/docs/install) with Owner (or IAM Admin) rights on the project. Run once:

```bash
PROJECT_ID="my-project-id"
GITHUB_REPO="my-org/calculon"          # owner/repo
SA_NAME="github-deployer"
SA_EMAIL="${SA_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"
PROJECT_NUMBER="$(gcloud projects describe "${PROJECT_ID}" --format='value(projectNumber)')"

# 0. APIs used by Workload Identity Federation
gcloud services enable sts.googleapis.com iamcredentials.googleapis.com \
  --project="${PROJECT_ID}"

# 1. Service account used by the workflow
gcloud iam service-accounts create "${SA_NAME}" \
  --project="${PROJECT_ID}" \
  --display-name="GitHub Actions deployer"

# 2. Roles the deploy needs (see "Service account permissions" below)
for ROLE in \
  roles/firebaseapphosting.developer \
  roles/developerconnect.readTokenAccessor \
  roles/serviceusage.serviceUsageConsumer; do
  gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
    --member="serviceAccount:${SA_EMAIL}" \
    --role="${ROLE}" \
    --condition=None
done

# 3. Workload Identity Pool and GitHub OIDC provider
gcloud iam workload-identity-pools create "github" \
  --project="${PROJECT_ID}" \
  --location="global" \
  --display-name="GitHub Actions"

gcloud iam workload-identity-pools providers create-oidc "calculon" \
  --project="${PROJECT_ID}" \
  --location="global" \
  --workload-identity-pool="github" \
  --display-name="calculon repository" \
  --issuer-uri="https://token.actions.githubusercontent.com" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.ref=assertion.ref" \
  --attribute-condition="assertion.repository == '${GITHUB_REPO}' && assertion.ref == 'refs/heads/main'"

# 4. Let only this repository impersonate the service account
gcloud iam service-accounts add-iam-policy-binding "${SA_EMAIL}" \
  --project="${PROJECT_ID}" \
  --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/github/attribute.repository/${GITHUB_REPO}"

# 5. Let the service account start builds that run as the backend's
#    runtime service account (granted on that account only, not project-wide)
gcloud iam service-accounts add-iam-policy-binding \
  "firebase-app-hosting-compute@${PROJECT_ID}.iam.gserviceaccount.com" \
  --project="${PROJECT_ID}" \
  --role="roles/iam.serviceAccountUser" \
  --member="serviceAccount:${SA_EMAIL}"

# 6. Value for GCP_WORKLOAD_IDENTITY_PROVIDER
gcloud iam workload-identity-pools providers describe "calculon" \
  --project="${PROJECT_ID}" \
  --location="global" \
  --workload-identity-pool="github" \
  --format="value(name)"
```

The attribute condition means only workflows from this repository, running on `main`, can get Google Cloud credentials. Use the immutable `assertion.repository_id` instead of `assertion.repository` if you want to protect against the repository being renamed and the name reused.

## Service account permissions

The service account gets only what `firebase apphosting:rollouts:create` needs, and no access to the app's data:

| Role                                                                                          | Why                                                                                                                                                                     |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Firebase App Hosting Developer (`roles/firebaseapphosting.developer`)                         | Read the backend, create builds and rollouts. Unlike Firebase App Hosting Admin, it cannot create or delete backends or manage domains.                                 |
| Developer Connect Read Token Accessor (`roles/developerconnect.readTokenAccessor`)            | The CLI reads the backend's repository link and gets a read-only GitHub token to resolve the commit.                                                                    |
| Service Usage Consumer (`roles/serviceusage.serviceUsageConsumer`)                            | The CLI checks that the App Hosting API is enabled before deploying.                                                                                                    |
| Service Account User (`roles/iam.serviceAccountUser`), on `firebase-app-hosting-compute` only | Builds and rollouts run as the backend's runtime service account, so creating them needs `iam.serviceAccounts.actAs` on it. Without it the rollout fails with HTTP 403. |

Firebase App Hosting Admin (`roles/firebaseapphosting.admin`) also works in place of the Developer role, but grants more than the deploy needs. If you deploy with `--git-branch` instead of `--git-commit`, the CLI also lists branches, which needs `roles/developerconnect.user`.

## Avoid double deploys

When a backend is connected to GitHub, App Hosting by default starts its own rollout on every push to the live branch. With this workflow in place, that would deploy each commit twice, and the automatic rollout would skip the tests. Turn it off:

1. Open the [Firebase console](https://console.firebase.google.com/) and select the project.
2. Go to **Hosting & Serverless → App Hosting** and click **View** on the backend.
3. Open **Settings → Deployment**.
4. Turn off **Automatic rollouts** and save.

The repository connection must stay in place: the workflow's rollouts still build from it.
