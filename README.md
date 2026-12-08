# LAR TRACK (código actual: “Rail Link”) — Gestão de operações ferroviárias · Corredor do Lobito

> **Nota de nomenclatura.** O código aqui incluído é o protótipo criado com o título
> **“Rail Link”** (é esse o nome que aparece no ecrã e no `<title>`). Foi preparado para
> entrega sob o nome de projecto **LAR TRACK**. Se forem a mesmas coisas, basta mudar o título em
> `index.html` (`<title>` e `<h1>`). Nenhum outro nome ou integração foi inventado.

Protótipo web **sem dependências e sem passo de compilação** (HTML + CSS + JavaScript puro) para
registar comboios, pedidos de avanço e cruzamentos, e para **notificar** o Centro de Controlo
Operacional (CCO) e as estações.

## 1. Funcionalidades existentes

| Área | O que faz hoje |
|---|---|
| **Contas e perfis** | Entrada com utilizador e senha. Perfis: **admin** (gere utilizadores), **CCO** e **estação** (uma das 11: Lobito, Catumbela, Benguela, Cubal, Ganda, Caála, Huambo, Kuito, Munhango, Luena, Luau). O posto vem da conta; já não se escolhe no cabeçalho. Ver `docs/AUTH.md`. |
| **Painel** | 4 indicadores (comboios registados, em marcha, avanços pendentes, cruzamentos previstos) + listas de comboios em marcha, avanços pendentes e próximos cruzamentos. |
| **Comboios** | Registar comboio (n.º, tipo: Minério / Carga geral / Contentores / Passageiros, origem, destino, partida e chegada **previstas**). Botões *Registar partida* / *Registar chegada* gravam a hora **real** (relógio do dispositivo) e mostram atraso/adiantamento em minutos. Remover comboio. Estados: Programado → Em marcha → Chegou. |
| **Avanço** | Criar pedido de avanço (comboio, da estação, para a estação, **estação a quem se pede**, hora pretendida, observações). Autorizar / Recusar. |
| **Cruzamentos** | Registar cruzamento (comboio A, comboio B, estação/desvio, hora, quem tem prioridade). Marcar como realizado. Remover. |
| **Alertas** | Histórico de alertas (últimos 60). O CCO vê todos; uma estação vê os dirigidos a si. Contador de não lidos para o CCO (`rl_seen`). |
| **Notificações** | **CCO**: sinal sonoro + aviso no ecrã a cada pedido de avanço, cruzamento, partida, chegada e decisão de avanço. **Estação pedida**: toque de telefone + vibração + cartão no topo, repetido de 4 em 4 s até Autorizar / Recusar / Atender. |
| **Dados partilhados** | Se a página correr como Artifact publicado do Claude com a capacidade `db`, os dados são partilhados em tempo real entre aparelhos. Caso contrário usa `localStorage` (só no aparelho). O estado aparece no cabeçalho (“● Ligado” / “○ Modo local”). |

## 2. Tecnologias

- HTML5, CSS3 (variáveis CSS, modo claro/escuro automático, áreas seguras para telemóvel), JavaScript ES5/ES2017 em *scripts* clássicos (sem módulos, sem *bundler*).
- APIs do navegador: `localStorage`, Web Audio API (toques), Vibration API, Notification API.
- Opcional: *runtime* de Artifacts do Claude (`claude.use("db")`) — **só existe quando a página é publicada como Artifact**. Não é uma biblioteca instalável.
- **Dependências npm/pip: nenhuma.** Não há `package.json` porque não é necessário.

## 3. Estrutura de pastas

```
lar-track/
├── index.html              Estrutura da página (cabeçalho, separadores, formulários)
├── css/styles.css          Todos os estilos (tema claro/escuro)
├── js/                     Carregados por esta ordem (ver index.html)
│   ├── config.js           Lista de estações, chaves, estado global (posto R, CID)
│   ├── utils.js            Funções auxiliares ($, esc, fmt, uid, toast…)
│   ├── auth.js             Adaptador de autenticação (Auth, localStorage) e permissões (PERMS, can)
│   ├── audio.js            Toque, bip, vibração, notificações do navegador, ciclo de toque
│   ├── store.js            Camada de dados: put/del, subscrição db, alternativa localStorage, alertas
│   ├── views.js            Renderização (render, trem, av, cz, lalert) e lógica de estados
│   ├── actions.js          Acções e formulários com validação: addTrain, addAvanco, addCruz, reg, decide, cruz, ack
│   ├── authui.js           Ecrãs de configuração inicial, entrada, troca de senha e gestão de utilizadores
│   └── main.js             Ligação dos botões/formulários, arranque, ligação ao db
├── tools/build_single_file.py   Junta tudo num só HTML (para publicar como Artifact)
├── docs/ARQUITECTURA.md    Modelo de dados, fluxo de alertas, limitações e sugestões
└── README.md
```

## 4. Instalar e executar

Não há nada para instalar. Escolha uma opção:

```bash
# A) Abrir directamente: dê duplo clique em index.html (funciona em file://)

# B) Servidor local (recomendado)
cd lar-track
python3 -m http.server 8080        # abrir http://localhost:8080
```

Em modo local os dados ficam no `localStorage` do navegador; o som só toca depois de um toque/clique
na página ou de carregar em **Activar som**.

**Gerar ficheiro único** (para Artifact do Claude ou envio por anexo):

```bash
python3 tools/build_single_file.py   # cria dist/lar-track.single.html
```

## 5. Como desenvolver

- Os *scripts* partilham o âmbito global (por isso o `onclick="decide(...)"` no HTML gerado funciona). A **ordem** em `index.html` importa.
- Os botões das listas usam `data-a`/`data-id` e são tratados em `main.js` (não escreva `onclick` em strings HTML). Fluxo típico: acção em `actions.js` → `put()`/`del()` em `store.js` → `render()` em `views.js`.
- Para criar um alerta use `alerta(tipo, mensagem, estacaoDestino, refId, tocar)`. `tocar=true` faz a estação destino tocar até atender.
- Para mudar estações, edite `EST` em `js/config.js`.
- Teste manual mínimo: registar comboio → *Registar partida* → criar avanço para “Ganda” → trocar o posto para Ganda (toque) → Autorizar → trocar para CCO (alertas).

## 6. Alterações desta revisão

| Tipo | O que mudou |
|---|---|
| **Correcção** | `confirm()`/`alert()` não funcionam em Artifacts publicados (o *Remover* nunca executava e as mensagens de erro não apareciam). Agora a remoção pede 2.º toque em “Confirmar remoção?” e os avisos saem no cartão do fundo do ecrã. |
| **Correcção** | Em modo local, *Atender* / *Autorizar* faziam o telefone tocar de novo (cada gravação de alerta voltava a disparar o aviso). |
| **Correcção** | Registar um comboio com n.º já existente apagava as horas reais do anterior; agora é bloqueado. Segunda decisão sobre o mesmo avanço também é bloqueada (“já foi autorizado”). |
| **Segurança** | Dados vindos da base partilhada eram inseridos em HTML/`onclick` sem escape. Agora todo o texto passa por `esc()` (que também escapa `'`) e os botões usam `data-a`/`data-id` com um único ouvinte de cliques. |
| **Validação** | Origem ≠ destino; chegada prevista > partida prevista; avisos claros se ainda não há comboios para avanço/cruzamento. |
| **Robustez** | `localStorage` protegido em todos os pontos; alertas limitados a 200 (`MAX_ALERTS`); estado “a verificar / local / a sincronizar / ligado” desde o arranque; avisos de notificação só pedem permissão em *Activar som*; as listas de comboios já não se refazem a cada actualização (não fecham o menu aberto). |
| **Acessibilidade** | `label for=`, avisos com `aria-live`, foco visível, botões com 40 px de altura mínima. |
| **Build** | `build_single_file.py` falha com mensagem clara se faltar o CSS/JS em vez de gerar um ficheiro quebrado. |

Verificado com um teste de fumo em jsdom (arranque, validações, fluxo partida → avanço → decisão, escape de HTML, remoção com confirmação, limite de alertas). Esse teste não vai incluído no projecto.

**Modo de armazenamento.** Em `js/config.js`, `USE_SHARED=false` (por defeito) usa só `localStorage`. Mude para `true` apenas se publicar como Artifact do Claude com a capacidade `db`.

## 7. Autenticação (novo)

1. Na primeira abertura aparece o ecrã **Criar administrador**.
2. O admin entra em **Utilizadores** e cria as contas do CCO e de cada estação (senha temporária gerada ou escrita por si; o utilizador troca-a no primeiro acesso).
3. Cada perfil só vê e faz o que a tabela de permissões deixa (`PERMS` em `js/auth.js`). Pedidos e alertas ficam com o nome de quem os fez e de quem decidiu.

Senhas guardadas com PBKDF2-SHA256 + salt, bloqueio de 60 s após 5 falhas, sessão de 8 h. Requer HTTPS ou `localhost` (GitHub Pages serve HTTPS). Detalhes, limites e plano MySQL em `docs/AUTH.md`.

## 8. O que NÃO existe (não foi implementado)

- **Sem ligação à LAR**, a sistemas de sinalização/CTC, **sem GPS ou localização de comboios**, sem base de dados real (SQL/NoSQL), sem API própria.
- **Autenticação só no navegador**: as contas e as permissões vivem no `localStorage`, por isso **não são segurança real** e cada aparelho tem as suas contas. A migração para MySQL está descrita em `docs/AUTH.md`.
- Sem SMS, WhatsApp, e-mail ou notificações *push* com a aplicação fechada — o toque só funciona com a página aberta.
- Sem edição de registos (só criar/remover), sem deteção automática de conflitos entre comboios, sem quilometragem, sem relatórios/exportação, sem dados de exemplo.

Ver `docs/ARQUITECTURA.md` para detalhes e riscos conhecidos.

> **Aviso:** é um protótipo de demonstração. Não o use para autorizar movimentos reais de comboios sem autenticação, registo auditável e validação pela entidade operadora.
