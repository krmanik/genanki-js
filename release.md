Install from npm
```
npm install genanki-js
```
```js
import { Model, Deck, Package } from "genanki-js"
```

genanki zip file contains two folder

- `dist` : This folder contains `genanki.js` file for `<script>` tags. If project already configured with [sql.js](https://github.com/sql-js/sql.js) and [JSZip](https://github.com/Stuk/jszip) then just add `genanki.js` file to project. It also contains the npm builds `genanki.mjs` (ES module) and `genanki.cjs` (CommonJS).

- `sample` : This folder contains [sql.js](https://github.com/sql-js/sql.js), [FileSaver.js](https://github.com/eligrey/FileSaver.js), [JSZip](https://github.com/Stuk/jszip) and [genanki.js](https://github.com/krmanik/genanki-js). It is ready to use folder.


View [Documentation](https://krmanik.github.io/genanki-js/)