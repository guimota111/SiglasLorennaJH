# GU Macros — Busca de Siglas

Site estático para localizar de forma rápida e clara as siglas de patologia
geniturinária (**GU Macros**), com interface bilíngue **Português / Inglês**.

🔎 **278 siglas** organizadas em 6 categorias (Próstata, Bexiga, Rim, Testículo,
Adrenal, Geral), extraídas do documento `GU_Macros_2025_Update_1.docx`.

## Funcionalidades

- **Busca por código** (ex.: `336`, `ATYP`, `PNI`) — o código exato aparece primeiro.
- **Busca por termo clínico** (ex.: `gleason`, `intraductal`, `adenosis`).
- **Navegação por categoria** com filtros rápidos.
- **Copiar o código** com um clique (cola pronto no sistema de laudos, ex.: `\336`).
- Também é possível copiar a descrição completa.
- **Interface em PT/EN** (alterna no canto superior direito; preferência é lembrada).
- Funciona **offline** e em celular — sem dependências externas.

### Atalhos de teclado
- `/` foca a busca · `Esc` limpa a busca.

> As descrições clínicas são reproduzidas **em inglês**, exatamente como no
> documento original, para preservar a precisão técnica. Apenas a interface é traduzida.

## Estrutura

```
index.html    Página principal
styles.css    Estilo (visual clínico e limpo)
app.js        Busca, filtros, i18n e cópia
data.js       As 278 siglas (gerado a partir do .docx)
data.json     Mesmos dados em JSON (referência)
```

## Como publicar no GitHub Pages

Há duas opções — escolha **uma**:

**Opção A — Deploy a partir de um branch (mais simples):**
1. No repositório, vá em **Settings → Pages**.
2. Em *Build and deployment → Source*, escolha **Deploy from a branch**.
3. Selecione o branch desejado e a pasta **/ (root)**. Salve.
4. Em ~1 minuto o site fica disponível na URL mostrada.

**Opção B — GitHub Actions (já incluso):**
1. Em **Settings → Pages → Source**, escolha **GitHub Actions**.
2. O workflow `.github/workflows/deploy.yml` publica automaticamente a cada push.

## Atualizar as siglas no futuro

Os dados ficam em `data.js`. Para regenerar a partir de um novo `.docx`,
extraia o texto do documento e reconstrua a lista no mesmo formato:

```js
window.MACROS = [
  { "code": "336", "description": "...", "category": "PROSTATE", "subcategory": "..." },
  ...
];
```
