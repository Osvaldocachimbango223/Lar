# Autenticação e permissões

## Estado actual (protótipo, tudo no navegador)

- Contas em `localStorage` (`raillink_users_v1`), sessão em `raillink_session_v1` (8 h), tentativas falhadas em `raillink_fails_v1`.
- Senhas: **PBKDF2-SHA256, 150 000 iterações, salt de 16 bytes por utilizador** (Web Crypto). Nunca se guarda a senha. Exige HTTPS ou `localhost`.
- Perfis: `admin` (gere utilizadores), `cco`, `estacao` (ligada a um posto = uma das 11 estações).
- Primeira utilização: ecrã para criar o administrador. Contas criadas pelo admin têm senha temporária (gerada ou escrita pelo admin) e **têm de a trocar no primeiro acesso**. O admin pode repor senhas e desactivar contas; não pode desactivar a própria conta nem o último admin activo.
- Bloqueio de 60 s após 5 senhas erradas; mensagem igual para “utilizador inexistente” e “senha errada”.
- Auditoria leve: cada alerta e pedido guarda quem o fez (`u`) e quem decidiu (`dec`).

### Limites (leia antes de confiar)
1. **Não é segurança real.** Quem tiver acesso ao navegador pode editar o `localStorage`, apagar o bloqueio ou criar uma sessão falsa. Serve para organizar quem faz o quê e evitar enganos.
2. **As contas existem só em cada navegador/aparelho.** Cada telemóvel precisa do seu próprio admin. Só com o backend as contas passam a ser comuns.
3. Não há recuperação de senha (se o único admin esquecer, é preciso limpar o `localStorage`). No backend, defina um processo de recuperação.

## Quem pode fazer o quê (`PERMS` em `js/auth.js`)

| Acção | admin | cco | estação |
|---|:--:|:--:|:--:|
| Gerir utilizadores | ✔ | | |
| Registar / remover comboio | ✔ | ✔ | |
| Registar partida / chegada | ✔ | ✔ | só se for a estação de origem / destino |
| Criar pedido de avanço | ✔ | ✔ | ✔ |
| Autorizar / recusar avanço | ✔ | | só a estação a quem se pede |
| “Atender” o toque | | | só a estação destinatária |
| Criar / concluir / remover cruzamento | ✔ | ✔ | |

São valores por defeito sugeridos: confirme-os com quem opera o corredor e altere a tabela `PERMS`.

## Migração para MySQL

A app só fala com o objecto `Auth` (`js/auth.js`) e com `can()`. Todos os métodos de `Auth` já devolvem Promise: para migrar, crie uma implementação com a mesma interface que chama a API, e mantenha `PERMS` apenas para esconder botões.

| Método `Auth` | Pedido sugerido |
|---|---|
| `init()` | `GET /auth/me` |
| `needsSetup()` | `GET /auth/setup-needed` |
| `setup(o)` | `POST /auth/setup` (só funciona se não houver utilizadores) |
| `login(u,s)` | `POST /auth/login` |
| `logout()` | `POST /auth/logout` |
| `list()` / `create(o)` | `GET /users` / `POST /users` (só admin) |
| `setActive(id,on)` | `PATCH /users/:id` (só admin) |
| `resetPassword(id)` | `POST /users/:id/reset-password` (só admin) |
| `changePassword(a,n)` | `POST /auth/change-password` |

### Esquema MySQL (8.0.16+)

```sql
CREATE TABLE users (
  id             VARCHAR(40)  PRIMARY KEY,
  username       VARCHAR(30)  NOT NULL UNIQUE,
  nome           VARCHAR(80)  NOT NULL,
  perfil         ENUM('admin','cco','estacao') NOT NULL,
  posto          VARCHAR(20)  NULL,
  password_hash  VARCHAR(255) NOT NULL,          -- argon2id ou bcrypt, calculado NO SERVIDOR
  must_change    TINYINT(1)   NOT NULL DEFAULT 0,
  ativo          TINYINT(1)   NOT NULL DEFAULT 1,
  failed_attempts INT         NOT NULL DEFAULT 0,
  locked_until   DATETIME     NULL,
  criado_em      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_posto CHECK ((perfil = 'estacao' AND posto IS NOT NULL) OR (perfil <> 'estacao' AND posto IS NULL))
);

CREATE TABLE sessions (
  token_hash CHAR(64)    PRIMARY KEY,            -- guarde só o hash do token
  user_id    VARCHAR(40) NOT NULL,
  expires_at DATETIME    NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### Checklist do servidor (o que o protótipo não pode garantir)
- Hash da senha com **argon2id ou bcrypt no servidor**; a senha viaja só por HTTPS. Os hashes PBKDF2 do `localStorage` **não se migram**: recrie as contas no MySQL.
- Sessão em cookie `HttpOnly; Secure; SameSite=Lax` (ou JWT curto) e `sessions` no servidor para poder revogar.
- **Repetir as regras de `PERMS` em cada rota** (ex.: só a estação `r` pode decidir o avanço; só admin gere utilizadores). Esconder botões no browser não protege nada.
- Limite de tentativas por utilizador **e** por IP; resposta igual para utilizador inexistente e senha errada.
- Registo de auditoria (quem, quando, o quê) numa tabela própria, em vez dos campos `u`/`dec`.
- Os dados operacionais (`trains`, `requests`, `crossings`, `alerts`) passam também para tabelas, com o utilizador autenticado como autor (nunca confiar num `user` enviado pelo browser).
