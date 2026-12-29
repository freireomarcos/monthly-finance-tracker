# Padrões de UI do front (Angular Material)

Regra de ouro: a interface usa **componentes do Angular Material**. Não há CSS global de página. O único estilo global é `src/styles/material.scss` (tema, tokens e utilitários mínimos). Layout e acabamento específicos vão em `styles` dentro do componente.

## Cor da marca e tema

- A cor principal fica em duas variáveis no topo de `src/styles/material.scss`: `$brand` (claro) e `$brand-dark` (escuro). Para trocar a identidade, edite essas duas linhas.
- As demais cores vêm dos tokens `--mat-sys-*` (superfície, texto, contorno). Superfícies e contornos neutros estão em `mat.theme-overrides`.
- Nunca use cor fixa em componente: use `var(--mat-sys-primary)`, `var(--mat-sys-on-surface-variant)`, `var(--mat-sys-outline-variant)` etc.

## Escala visual (fixa)

| Item | Valor |
|---|---|
| Fonte base | Inter 14 px (`html { font-size: 14px }`), campos 13 px, espaçamento entre letras 0 |
| Densidade | `-2` no tema |
| Raios | botões 6 px, campos 8 px, cartões 10 px, etiquetas (tag) 4 px, menu 8 px |
| Altura de controle | 40 px (campo, botão de filtro, toggle) |
| Ícones | 18 px; dentro de `matIconButton` sempre `size=18` |
| Menu lateral | 288 px, fundo escuro `--rail-bg` |
| Barra de título | 56 px, branca, borda inferior fina |
| Espaçamentos de página | `--page-pad-x: 28px`, `--page-pad-y: 20px` |

Ajustes de tamanho, cor e forma dos componentes são feitos por **tokens do Material** (`--mat-button-*`, `--mat-form-field-*`, `--mat-table-*`...), não por regra sobre classe interna. Se for inevitável mirar classe interna (`.mat-mdc-*`), faça em um único lugar e comente o motivo na revisão.

## Estrutura de uma página

1. `<app-page-bar heading="..." subtitle="...">` com as ações como conteúdo projetado. A barra é fixa no topo e sangra até as bordas (usa as variáveis `--page-pad-*`). Para voltar: `backLink` e `backLabel`; etiqueta ao lado do título: `[bar-badge]`.
2. Conteúdo em cartões `app-section-card` (título, contador opcional e ações em `[card-actions]`). Ações dentro de `@if` precisam de `<ng-container card-actions>` envolvendo o `@if`, senão o Angular não projeta.
3. Cartão único para tabela + paginador: `mat-card appearance="outlined"` com `mat-table` e `app-pagination` (paginador transparente, separado por linha fina).
4. Vazio: `app-empty-state` (texto e, se houver, um botão em `[empty-action]`). Textos: "Nenhuma tag informada", "Nenhum link informado" etc.
5. Avisos: `app-alert` com `kind` = `error`, `warn` ou `info`. Carregando: `mat-progress-bar` indeterminado.

## Tabelas e listas

- Tabela: `mat-table` com `matColumnDef`; linha clicável com `cursor: pointer` e hover em `--mat-sys-surface-container-low`.
- Linhas ordenáveis por arrastar (atividades): linhas `div` em flex com `align-items: center`, borda fina e raio de 8 px. O `mat-list` de duas linhas não centraliza o conteúdo na vertical.
- Situação: `app-tag` (`mat-chip` retangular, sem borda). Pendência: ícone de alerta (`alert`) na cor `--mat-sys-tertiary`, igual na lista e na tela Planejar.
- Menu de ações: `app-menu-actions` (`mat-menu`); ação destrutiva com a classe `menu-danger`.
- Filtro de situação: `mat-button-toggle-group` com `hideSingleSelectionIndicator`; selecionado em cor da marca suave (12% de opacidade); contador em etiqueta pequena e cinza.

## Formulários

- Todo campo é `mat-form-field` (outline) com `matInput`, `mat-select` ou autocomplete. Dropdown: `app-select` (passa `label`, `hint`). Busca de texto: campo com ícone `matPrefix`.
- Ações do campo (copiar, restaurar padrão, regerar com IA): botões `matIconButton matSuffix` de 18 px, com `matTooltip`. Quando o campo tem título fixo acima (Motivo), use a linha de cabeçalho `título + ações` (botões de 28 px) e `mat-form-field` sem rótulo.
- Pares de campos: grade de 2 colunas (`row2`). Campos de texto longos: mesma altura em grades (`rows` fixo), nunca altura automática em grade.
- Alturas e alinhamento: campo, seletor, toggle e botão de uma mesma linha têm 40 px e o mesmo centro vertical. O padding vertical do campo é 11 px; o dropdown (`mat-select`) usa 8 px (classe `dropdown` interna).
- Habilitar e desabilitar em bloco: `<fieldset [disabled]>` com borda zerada (o `Drawer` já zera `border`, `padding` e `margin`). **Nunca** deixe o `fieldset` nativo: ele desenha uma borda grossa.
- Checkbox: `mat-checkbox`. Liga/desliga: `mat-slide-toggle`.

## Drawers

- Sempre `app-drawer` (`mat-sidenav` em modo `over`): cabeçalho com título e "Fechar", corpo com rolagem e rodapé com ações. Larguras: padrão 720 px, `compact` 580 px, `narrow` 440 px, `wide` 1200 px.
- Fecha com ESC, com o botão "Fechar" e clicando no fundo escurecido. ESC é ignorado quando há um painel por cima (select, autocomplete, menu ou diálogo).
- Seções: `hr.drawer-section` (linha fina), `h3.drawer-subtitle` e `p.drawer-ajuda` (texto de apoio). Somente leitura: `app-alert kind="info"`.
- Recolhíveis: `mat-expansion-panel`, nunca `details`.
- Confirmação destrutiva ou resultado: `app-modal` / `app-confirm-modal` (`MatDialog`). Eles abrem sem animação de saída para nunca deixar a camada de fundo presa.

## Ícones e dicas

- Ícones: sempre `app-icon` ou `mat-icon svgIcon="nome"`. O catálogo está em `src/app/shared/icons.ts` (registrado no `MatIconRegistry`). Em botão com texto use `mat-icon`; em botão de ícone use `app-icon [size]="18"`.
- Dicas: **somente `matTooltip`**. Não use o atributo `title` (gera o balão nativo do navegador). Para parâmetros de componente que se chamavam `title`, use `heading` (o atributo `title` num componente vira tooltip nativo no host).

## Regras para código novo

1. Procure primeiro um componente do Material (ou um já criado em `src/app/shared/`) antes de escrever marcação própria.
2. Nada de CSS global de página, nada de classe de utilitário de layout compartilhada fora de `material.scss`.
3. Cores, raios e tamanhos por tokens do Material; nunca valores soltos que repitam o que o tema já define.
4. Depois de qualquer ajuste visual, meça no navegador (alturas, alinhamento vertical, corte de ícone) em vez de confiar só na captura.

## Gráficos

- Biblioteca: ECharts via `ngx-echarts`, sempre pelo componente `app-chart` (`shared/chart.ts`), que registra só os módulos usados (barra, linha, rosca, grade, legenda, título, tooltip), aplica as cores do tema claro/escuro e se redesenha ao trocar o tema.
- A tela só monta o `option` (computed) com dados; cores, eixos, tooltip e legenda vêm do `themed()` do componente. Não desenhar gráfico em SVG à mão.
- Rosca: `radius ['56%','80%']`, `center ['30%','50%']`, legenda vertical à direita e total no centro via `title`.
- Cards dos gráficos usam `app-section-card`; KPIs ficam em cartões simples acima.
- Animação suave, definida no `themed()`: entrada de 700 ms e atualização de 300 ms com `quadraticOut`, sem atraso por elemento e sem aumento no hover (`emphasis.scale: false`). Não sobrescrever nas telas.
