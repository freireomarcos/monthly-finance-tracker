# Padrões de UI do front (PrimeNG)

Regra de ouro: a interface usa **componentes do PrimeNG** (e o Angular CDK para arrastar e soltar). Não há Angular Material no projeto. O único estilo global é `src/styles/theme.scss` (tokens da marca e utilitários mínimos). Layout e acabamento específicos vão em `styles` dentro do componente.

## Licença do PrimeNG

O PrimeNG 22 usa a PrimeUI License, não MIT. Para pessoa física e projeto open source não comercial vale a licença Community (gratuita, renovação anual). A chave fica no campo `primeLicense` do `public/config.json` (fora do git; modelo em `config.example.json`) e é lida em `src/main.ts` antes do bootstrap. Sem chave válida aparece o selo "Invalid PrimeUI License".

## Cor da marca e tema

- O preset do PrimeNG está em `src/app/core/prime-theme.ts` (`BrandPreset`, sobre o Aura). A cor principal da marca é a paleta `primary` ali (claro `#2b416b`, escuro `#4f6fa8`). Para trocar a identidade, edite essa paleta e o `--app-primary` em `theme.scss`.
- O modo escuro usa o atributo `data-theme="dark"` na raiz (`darkModeSelector` do preset e `ThemeService`).
- As cores do app vêm dos tokens `--app-*` de `theme.scss` (superfície, texto, contorno, erro...). Nunca use cor fixa em componente: use `var(--app-primary)`, `var(--app-on-surface-variant)`, `var(--app-outline-variant)` etc. Para estilizar componente do PrimeNG, prefira as variáveis `--p-*` dele.

## Escala visual

| Item | Valor |
|---|---|
| Fonte base | Inter 14 px (`html { font-size: 14px }`) |
| Ícones | 16 px no texto, 18 px em botão de ícone (`app-icon`) |
| Menu lateral | 288 px, fundo escuro `--rail-bg` |
| Barra de título | 56 px, borda inferior fina |
| Espaçamentos de página | `--page-pad-x: 28px`, `--page-pad-y: 20px` |

## Estrutura de uma página

1. `<app-page-bar heading="..." subtitle="...">` com as ações como conteúdo projetado. A barra é fixa no topo e sangra até as bordas. Para voltar: `backLink` e `backLabel`; etiqueta ao lado do título: `[bar-badge]`.
2. Conteúdo em `app-section-card` (título, contador opcional e ações em `[card-actions]`). Ações dentro de `@if` precisam de `<ng-container card-actions>` envolvendo o `@if`.
3. Cartão único para tabela: `p-card` com a classe `card-flush` e `p-table`.
4. Vazio: `app-empty-state` (texto e, se houver, um botão em `[empty-action]`).
5. Avisos: `app-alert` com `kind` = `error`, `warn` ou `info`. Carregando: `p-progress-bar` indeterminado.

## Tabelas, cartões e listas

- Tabela: `p-table size="small"` com os templates `#header` e `#body`; linha clicável com `cursor: pointer`.
- Situação: `app-tag` (`p-tag` com severidade). Menu de ações: `app-menu-actions` (`p-popover`).
- Controle mensal: quadro de três colunas (A pagar, Parcial, Pagas) com `cdkDropListGroup`. Soltar um cartão não muda estado: abre o drawer da conta (Pagas e Parcial) ou pede confirmação para desfazer pagamentos (A pagar). O status continua derivado dos pagamentos. Todo atalho do arrastar existe também como botão no cartão.
- Regras puras de tela (`dueInfo`, `variationPercent`...) ficam em `core/*-rules.ts` com `.spec.ts`.

## Formulários

- Todo campo de texto: `<app-field label="...">` com `<input pInputText>` (rótulo flutuante). Dropdown: `app-select` (passa `label`, `hint`; vira busca a partir de 8 opções). Data: `p-datepicker` com `dateFormat="dd/mm/yy"` dentro de `app-field`. Número inteiro: `p-inputnumber`.
- Pares de campos: grade de 2 colunas (`row2`). Habilitar e desabilitar em bloco: `<fieldset [disabled]>` (o `Drawer` zera `border`, `padding` e `margin`).
- Checkbox: `p-checkbox`. Liga/desliga: `p-toggleswitch`. Ambos dentro de `label.check-line` / `label.switch-line`.

## Drawers e modais

- Sempre `app-drawer` (`p-drawer` à direita): cabeçalho com título e "Fechar", corpo com rolagem e rodapé com ações. Larguras: padrão 720 px, `compact` 580 px, `narrow` 440 px, `wide` 1400 px.
- Fecha com ESC, com o botão "Fechar" e clicando no fundo escurecido. ESC é ignorado quando há um painel por cima (select, datepicker, popover ou diálogo).
- Seções: `hr.drawer-section`, `h3.drawer-subtitle` e `p.drawer-ajuda`. Somente leitura: `app-alert kind="info"`.
- Confirmação destrutiva: `app-modal` / `app-confirm-modal` (`p-dialog`).
- Avisos rápidos: `ToastService` (`p-toast` no `app-toast-host`, na raiz).

## Ícones e dicas

- Ícones: sempre `<app-icon name="..." />`. O catálogo está em `src/app/shared/icons.ts`. Botão só de ícone: `<button pButton variant="text" severity="secondary" appIconBtn>`.
- Botões: `pButton` (preenchido), `variant="outlined"` ou `variant="text"`, `severity="secondary"` para ações neutras; ação destrutiva com a classe `btn-danger`.
- Dicas: **somente `pTooltip`**. Não use o atributo `title`. Para parâmetros de componente que se chamavam `title`, use `heading`.

## Regras para código novo

1. Procure primeiro um componente do PrimeNG (ou um já criado em `src/app/shared/`) antes de escrever marcação própria.
2. Nada de CSS global de página, nem classe de utilitário de layout compartilhada fora de `theme.scss`.
3. Cores por tokens `--app-*` ou `--p-*`; nunca valores soltos que repitam o que o tema já define.
4. Depois de qualquer ajuste visual, meça no navegador (alturas, alinhamento vertical, corte de ícone) em vez de confiar só na captura.

## Gráficos

- Biblioteca: ECharts via `ngx-echarts`, sempre pelo componente `app-chart` (`shared/chart.ts`), que registra só os módulos usados (barra, linha, rosca, grade, legenda, título, tooltip), aplica as cores do tema claro/escuro e se redesenha ao trocar o tema.
- A tela só monta o `option` (computed) com dados; cores, eixos, tooltip e legenda vêm do `themed()` do componente. Não desenhar gráfico em SVG à mão.
- Rosca: `radius ['56%','80%']`, `center ['30%','50%']`, legenda vertical à direita e total no centro via `title`.
- Cards dos gráficos usam `app-section-card`; KPIs ficam em `p-card` simples acima.
- Animação suave, definida no `themed()`: entrada de 700 ms e atualização de 300 ms com `quadraticOut`, sem atraso por elemento e sem aumento no hover (`emphasis.scale: false`). Não sobrescrever nas telas.
