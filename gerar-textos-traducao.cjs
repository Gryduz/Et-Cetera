const fs = require("fs");
const vm = require("vm");
const caminho = "textos-traducao-jogo.js";
const catalogo = vm.runInNewContext(fs.readFileSync(caminho, "utf8") + "; CATALOGO_TRADUCAO_JOGO");
for (const [original, entrada] of Object.entries(catalogo)) {
    if (!original || typeof entrada.traducao !== "string" || typeof entrada.categoria !== "string")
        throw new Error("Entrada inválida: " + original);
}
console.log("Catálogo validado: " + Object.keys(catalogo).length + " entradas.");
