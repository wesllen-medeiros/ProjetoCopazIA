# Contas e projeto — CopazAI (GCP)

Conta ativa: **wesllenmedeiros10@gmail.com**  
Projeto: **copazai**

```bash
# Ver contas já autenticadas
gcloud auth list

# Conta e projeto deste repositório
gcloud config set account wesllenmedeiros10@gmail.com
gcloud config set project copazai

# Credenciais usadas pelo Cloud SQL Auth Proxy e SDKs (ADC)
gcloud auth application-default login
gcloud auth application-default set-quota-project copazai
```

Opcional: configuração nomeada só para este projeto (evita misturar com outros):

```bash
gcloud config configurations create copazai
gcloud config set account wesllenmedeiros10@gmail.com --configuration=copazai
gcloud config set project copazai --configuration=copazai
gcloud config configurations activate copazai
```

---

Conexão **Cloud SQL** (proxy local): ver **CLOUD_SQL_PROXY.md** e `./run-herax-cloud-sql-proxy.sh`.

Deploy **Cloud Run** (produção), projeto `copazai` / região `us-east1`:

```bash
# ordem: backend → comercial → frontend
cd copazIA-backend && npm run deploy:prod
cd copazIA-comercial && npm run deploy:prod
cd copazIA-frontend && npm run deploy:prod
```
