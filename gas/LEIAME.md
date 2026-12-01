# QA Linac (AAPM PG 8.b + TG-198): instalação no Google

Tempo estimado: uns 10 minutos. Não é preciso saber programar.

## 1. Criar o banco de dados (Planilha Google)
1. No Google Drive, crie uma **Planilha Google** nova, por exemplo "QA Linac — Banco de dados".
2. Nela, vá em **Extensões → Apps Script**.

## 2. Colar o código
No editor do Apps Script:
1. Apague o conteúdo de `Código.gs` e cole o conteúdo de **Code.gs**.
2. Clique em **+ → HTML**, dê o nome **Index** (exatamente assim) e cole o conteúdo de **Index.html**.
3. (Opcional) Em ⚙️ *Configurações do projeto*, marque "Mostrar o arquivo de manifesto" e substitua `appsscript.json` pelo arquivo enviado. Isso deixa o fuso em America/Sao_Paulo.
4. Salve (Ctrl+S).

## 3. Preparar o banco
1. Volte à planilha e recarregue a página. Aparece o menu **QA TG-198**.
2. Clique em **QA TG-198 → 1. Preparar banco de dados** e autorize o acesso (Planilhas e Drive).
   Isso cria as abas `Config`, `Sessoes`, `Itens` e `Resultados`, além da pasta **"QA TG-198 — Relatórios"** no Drive. Dentro dela, o app organiza sozinho as pastas por ano, máquina e periodicidade.

## 4. Publicar o app
1. No Apps Script: **Implantar → Nova implantação → tipo: App da Web**.
2. *Executar como:* **Eu** (o dono da planilha). *Quem pode acessar:* **qualquer pessoa da sua organização**
   (ou "somente eu", na fase de testes).
3. Copie a URL gerada. Esse é o endereço do app (funciona no computador e no celular).
4. Depois de alterar o código: **Implantar → Gerenciar implantações → ✏️ → Nova versão**.

## 5. Primeiro uso
- **Configurações**: nome do serviço, máquinas (classe nIMRT / IMRT / SRS, que define as tolerâncias escalonadas), energias de fótons e elétrons, físicos e itens aplicáveis.
- **Início → Nova sessão**: máquina, frequência, data e físico. Cada teste abre o próprio módulo de preenchimento.
- Os campos de **baseline/referência** (fundo azulado ↺) vêm preenchidos com o último registro da mesma máquina.
- Um item reprovado exige o preenchimento de "Ação tomada".
- **Gerar relatório**: o PDF é salvo na pasta do Drive e fica vinculado à sessão.

## Onde ficam os dados
| Aba | Conteúdo |
|---|---|
| `Sessoes` | Uma linha por sessão (data, máquina, frequência, físico, status, contagens, link do PDF) |
| `Itens` | Dados completos de cada item preenchido (JSON). É de onde o app lê. |
| `Resultados` | Uma linha por medida: valor calculado, tolerância e status. **Use esta aba como fonte no Looker Studio** para montar painéis de BI. |

Não edite as abas `Itens` e `Config` à mão. As abas `Sessoes` e `Resultados` podem ser lidas e filtradas à vontade.

## Modo local
O mesmo `Index.html`, aberto direto no navegador, funciona sozinho e salva os dados no próprio navegador.
Use para testes. Em Configurações há exportação e importação de backup em JSON.

## Ao atualizar o app
Substitua os arquivos alterados (veja no histórico do GitHub quais mudaram) e crie uma **nova versão** em
**Implantar → Gerenciar implantações → ✏️ → Nova versão**. Novas colunas nas abas são criadas automaticamente.
