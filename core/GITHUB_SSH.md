# Guia de Conexão GitHub via SSH 🔒🚀

Para garantir a máxima segurança e evitar a necessidade de digitar senhas ou tokens constantemente, o projeto Hera utiliza exclusivamente a conexão via **SSH**.

## 1. Verificando Chaves Existentes
Antes de criar uma nova chave, verifique se você já possui uma:
```bash
ls -al ~/.ssh
```
Procure por arquivos como `id_ed25519.pub` ou `id_rsa.pub`.

## 2. Gerando uma Nova Chave SSH
Se não tiver uma, gere uma nova usando o algoritmo Ed25519 (mais seguro):
```bash
ssh-keygen -t ed25519 -C "seu-email@exemplo.com"
```
*Pressione Enter para aceitar o local padrão e escolha uma senha (passphrase) se desejar.*

## 3. Adicionando a Chave ao SSH-Agent
Inicie o agente e adicione sua chave privada:
```bash
eval "$(ssh-agent -s)"
ssh-add ~/.ssh/id_ed25519
```

## 4. Adicionando a Chave ao seu GitHub
1. Copie o conteúdo da sua chave **pública**:
   ```bash
   cat ~/.ssh/id_ed25519.pub
   ```
2. Vá para o seu GitHub: **Settings** -> **SSH and GPG keys** -> **New SSH key**.
3. Cole o conteúdo e dê um nome (ex: "PC Nitro - Hera").

## 5. Testando a Conexão
```bash
ssh -T git@github.com
```
*Você deve receber uma mensagem de boas-vindas do GitHub.*

## 6. Configurando o Repositório Local
Garanta que seu repositório está usando a URL SSH:
```bash
git remote set-url origin git@github.com:usuario/repositorio.git
```

---
*Segurança é prioridade no ecossistema Hera.*
