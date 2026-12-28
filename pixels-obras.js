(function (raiz) {
    function classificar(dados, indice) {
        if (!dados || dados[indice + 3] <= 0) return "vazio";
        const r = dados[indice], g = dados[indice + 1], b = dados[indice + 2];
        if (r === 128 && g === 128 && b === 128) return "cinza";
        return (r + g + b) / 3 > 127 ? "claro" : "vazio";
    }
    function analisar(dados) {
        let validos = 0, cinzas = 0;
        for (let i = 0; i + 3 < dados.length; i += 4) {
            const tipo = classificar(dados, i);
            if (tipo !== "vazio") validos++;
            if (tipo === "cinza") cinzas++;
        }
        return { validos, cinzas, possuiCinza: cinzas > 0, valorPonderado: validos + 3 * cinzas };
    }
    async function analisarImagem(src, normalizarTamanho = false) {
        const imagem = await new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error("Não foi possível carregar a imagem."));
            img.src = src;
        });
        const tamanho = imagem.naturalWidth === 25 && imagem.naturalHeight === 25 ? 25 : 20;
        const canvas = document.createElement("canvas");
        canvas.width = normalizarTamanho ? tamanho : imagem.naturalWidth;
        canvas.height = normalizarTamanho ? tamanho : imagem.naturalHeight;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(imagem, 0, 0, canvas.width, canvas.height);
        return { ...analisar(ctx.getImageData(0, 0, canvas.width, canvas.height).data),
            largura: imagem.naturalWidth, altura: imagem.naturalHeight, tamanho };
    }
    raiz.PixelsObras = { classificar, analisar, analisarImagem };
    if (typeof module !== "undefined" && module.exports) module.exports = raiz.PixelsObras;
})(globalThis);
