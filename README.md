# levsoul.com.br · site da Lev Soul

Site estático (GitHub Pages) que conversa só com funções do Supabase da clínica (`ls_site_*` para o público, `ls_cli_*` para a área do cliente). Nada aqui é segredo: a chave publicável só alcança essas funções, e cada uma tem a própria trava.

## Páginas
| Caminho | O que é | Fala com |
|---|---|---|
| `/` | Home (visual novo, etapa 7B) | `ls_site_config`, `ls_site_evento` |
| `/assinar/` | Contratação pelo site (A0 → A4), no visual novo | `ls_site_iniciar`, `ls_site_convite_abrir`, `ls_site_codigo_enviar`, `ls_site_aceitar`, `ls_site_pagamento_escolher`, `ls_site_estado` |
| `/c/TOKEN` | Link da porta assistida (secretária gera no Cortex) — o `404.html` redireciona para `/c/?t=TOKEN` | as mesmas, sem A0 |
| `/empresas/` | Parceria para empresas (visual novo): benefício sem custo para a empresa; o pedido de conversa abre o WhatsApp com a mensagem pronta. `/empresas/#colaborador` redireciona para `/ativar/#colaborador` | `ls_site_config`, `ls_site_evento` |
| `/escolas/` | Parceria para escolas (visual novo); mesmo pedido de conversa pelo WhatsApp | `ls_site_config`, `ls_site_evento` |
| `/ativar/` | Ativação do colaborador de empresa parceira, no visual da contratação (o script fica na própria página) | `ls_site_colab_iniciar`, `ls_site_colab_aceitar` |
| `/minha-conta/` | Área do cliente, no visual novo — login oficial (Supabase Auth: WhatsApp + código; senha opcional). Os pedidos abrem o WhatsApp do acolhimento com a mensagem pronta; só a desistência em 7 dias é registrada pela conta (`ls_cli_solicitar`) | `ls_site_conta`, `ls_cli_*` |
| `/nosso-nome/` · `/privacidade/` | Institucional e Política de Privacidade + Termo de Comunicação (visual novo; o texto legal é o mesmo de antes) | `ls_site_config`, `ls_site_evento` |

**Visual novo (etapa 7B).** Home, Nosso nome, Empresas e Escolas usam `assets/css/site.css`, `assets/js/site.js`, `assets/fonts/` e as imagens novas em `assets/img/`. São arquivos estáticos comuns: para mudar um texto, edita-se o HTML da página; ao mudar `site.css` ou `site.js`, troca-se o `?v=` nas quatro páginas para o navegador buscar de novo. O WhatsApp que recebe os pedidos de parceria fica no começo do bloco de parcerias em `site.js`. A contratação (`/assinar/` e `/c/`) usa `assets/css/fluxo.css` e o mesmo `assets/js/fluxo.js` de antes: as páginas novas mantêm os ids e as classes que esse script usa, então quem mexer no HTML delas não deve renomeá-los. A Minha conta usa `assets/css/conta.css` e o mesmo `assets/js/conta.js` de antes, com a mesma regra: não renomear ids nem classes. Nenhuma página usa mais `assets/css/lev.css`, que ficou no repositório só como histórico; `lev.js` continua sendo a base de todas.

Arquivos compartilhados: `assets/css/lev.css`, `assets/js/lev.js` (conexão + ajudantes + cabeçalho/rodapé), `assets/js/fluxo.js` (A0–A4), `assets/js/conta.js`, `assets/js/contrato.js` e `contrato-empresarial.js` (textos provisórios dos termos — o hash do texto vai no aceite).

## Banco (Supabase)
Os scripts do banco (`LS_v1_0_estrutura.sql`, `LS_v1_1_site_e_cliente.sql`) **não ficam neste repositório** (ele é público). Ficam com o dono.

Parâmetros que o site lê (fx0_parametros_geral): `ls_mensalidade_valor`, `ls_sessao_valor`, `ls_particular_valor`, `ls_rt_nome`, `ls_rt_crp`, `ls_email_contato`, `ls_whatsapp_equipe` (botão "Falar com a gente"), `ls_contrato_versao`, `ls_site_url`, `ls_retencao_lead_dias`.

## Publicar (GitHub Pages)
Settings → Pages → Source "Deploy from a branch" → `main` / `/ (root)`. O `CNAME` já aponta para `levsoul.com.br`.

DNS no Registro.br (apex + www):
```
A     @    185.199.108.153
A     @    185.199.109.153
A     @    185.199.110.153
A     @    185.199.111.153
CNAME www  centromedicojuditheferreira.github.io.
```
Depois, em Settings → Pages, marcar "Enforce HTTPS" (aparece quando o DNS propagar).

## Área do cliente — ligar o login (Supabase, uma vez)
1. Authentication → Providers → **Phone** → Enable. (Não precisa de Twilio: o gancho abaixo manda o código pelo WhatsApp.)
2. Authentication → Hooks → **Send SMS** → Enable · tipo "Postgres" · schema `public` · função `ls_auth_sms` → Save.
3. Authentication → Sessions (plano Pro) → "Time-box user sessions" = 30 dias (sessão lembrada por 30 dias, decisão de 24/10).
4. Authentication → Rate limits: manter os padrões.
Sem o gancho ligado, o site mostra "não conseguimos enviar o código" — nada quebra.

## WhatsApp (SM Click)
Chaves no cofre do Supabase (Vault): `smclick_api_key` e `smclick_instance`. Templates (ids no fx0): `ls_smclick_template_codigo` (autenticação, com "Copiar código"), `ls_smclick_template_convite`, `ls_smclick_template_boas_vindas`. Enquanto um template estiver vazio, as mensagens daquele tipo ficam em `ls_mensagens` com situação `fila` — nada sai.

## Pagamento
O site não conhece plataforma nenhuma. Quando a cobrança nasce (`ls_cobrancas`, situação `aberta`), o banco cria a assinatura na plataforma (hoje o Asaas) e grava `pix_copia_cola` / `plataforma_dados.checkout_url`. A confirmação do pagamento vira `situacao = 'paga'` e o banco faz o resto (ativa, gera a próxima, libera comissão no 2º mês).

**Tela A3 (regra do dono, 08/12/2026: o menor tempo e o menor número de toques).** O Pix e o botão do cartão aparecem na própria tela. Enquanto preparam, só "Gerando seu Pix…" ou "Preparando o pagamento no cartão…", sem botão de WhatsApp; depois de 45 s entra uma linha apontando o "Fale com a gente" do fim da página. A tela desenha só o que `ls_site_estado` devolve e consulta de 1 em 1 s enquanto prepara, de 3 em 3 s depois de pronta: cada consulta faz o banco colher as respostas da plataforma. O botão do cartão e o Pix só aparecem com `forma_pronta` (a plataforma já está na forma da aba aberta). Trocas de aba vão uma por vez, e só a última escolha. Regra completa em `empresa/regras/lev-soul-pagamento.md`.
