# QA Linac — AAPM TG-198 / MPPG 8.b

App web para registrar o controle de qualidade de aceleradores lineares seguindo o
[AAPM TG-198](https://aapm.onlinelibrary.wiley.com/doi/epdf/10.1002/mp.14992) (guia de implementação do TG-142) e o
[AAPM MPPG 8.b](https://aapm.onlinelibrary.wiley.com/doi/epdf/10.1002/acm2.14160).
Os itens das duas guidelines foram consolidados num catálogo único. Cada teste abre um módulo
próprio de preenchimento, com cálculo automático de desvios e avaliação pelo action limit.
Todo o histórico fica guardado numa Planilha Google.

## Funcionalidades

- **85 testes consolidados** (Diário, Semanal, Mensal, Anual). Itens equivalentes do PG 8.b e do TG-198 foram fundidos, mantendo as duas referências.
- **Módulos de medida** com cálculo automático:
  - output com correção kTP (pressão em mmHg, kPa ou mbar);
  - linearidade de MU;
  - output vs. gantry e vs. taxa de dose;
  - planura/simetria;
  - Winston-Lutz / isocentro;
  - fatores de output;
  - PSQA;
  - checklists funcionais.
- **"Como realizar"** em cada teste: resumo do procedimento indicando a fonte (TG-198 / PG 8.b). Os testes citados no texto são clicáveis.
- **Tolerâncias por classe de máquina** (nIMRT (3D) / IMRT-VMAT / SRS-SBRT) e **recursos por máquina** (IMRT/VMAT, gating, cunhas, TBI…). Os testes que não se aplicam somem da sessão.
- **Testes feitos em conjunto** (ex.: output mensal + câmara monitora de backup) abrem na mesma página. Os grupos são configuráveis.
- **Releituras**: um item reprovado pode ser marcado como "será refeito". Depois, pela sessão (ou pela tabela "Último QA concluído" no Início), registra-se a remedição, só das linhas reprovadas, e gera-se um relatório de releituras separado. O original fica preservado no histórico.
- **Baselines** pré-preenchidos com o último registro da máquina. **Gráficos de tendência** com faixa de tolerância.
- **Relatório PDF** por sessão, salvo no Google Drive, com assinatura de cada físico responsável e links para as evidências.
- **Evidências (upload)**: arquivos anexados em cada teste vão para a pasta da sessão no Drive e aparecem como link no app e no relatório.
- **Organização no Drive**:
  ```
  QA TG-198 — Relatórios/
    2026/
      TB/
        Testes Diários/01 - Janeiro/05 de Janeiro/        (relatório + evidências do dia)
        Testes Semanais/Semana 04 - (22/01 - 28/01)/      (semanas contadas a partir de 01/01; semana sem teste não gera pasta)
        Testes Mensais/                                   (03 - Março - Relatório Mensal.pdf, evidências com prefixo do mês)
        Teste Anual/                                      (relatório de cada etapa e releituras, com prefixo da data)
  ```
- **Convenção de sinal** destacada nos testes de borda de campo, jaws e indicadores de ângulo.
- **Base pronta para BI**: a aba `Resultados` tem uma linha por medida, com a coluna `releitura` identificando as remedições (fonte para o Looker Studio).

## Estrutura

```
src/            código-fonte da interface
  catalog.js    catálogo de testes (limites, linhas, módulos)
  proc.js       textos "Como realizar"
  engine.js     cálculos e avaliação aprovado/reprovado
  api.js        camada de dados (Google Sheets ou navegador)
  app.js        telas
  shell.html    HTML/CSS base
gas/            projeto Google Apps Script
  Code.gs       backend (Planilha Google + Drive)
  Index.html    app completo, gerado pelo build.py (não editar à mão)
  appsscript.json
  LEIAME.md     passo a passo de instalação
build.py        junta src/ em gas/Index.html
```

## Instalação

Veja [gas/LEIAME.md](gas/LEIAME.md). Em resumo: crie uma Planilha Google, cole `Code.gs` e
`Index.html` no Apps Script (Extensões → Apps Script), rode **QA TG-198 → Preparar banco de dados**
e publique como App da Web.

Para testar sem o Google, abra `gas/Index.html` direto no navegador. Nesse modo, os dados ficam salvos no próprio navegador.

## Desenvolvimento

Edite os arquivos em `src/` e rode `python3 build.py` para regenerar `gas/Index.html`.
No Apps Script, cada mudança exige **Implantar → Gerenciar implantações → Nova versão** para chegar à URL `/exec`.

## Aviso

Os textos "Como realizar" são resumos e não substituem a leitura dos documentos originais. Cada
serviço deve validar as tolerâncias e os procedimentos no seu programa de QA, sob responsabilidade
do físico médico responsável.

## Licença

[MIT](LICENSE)
