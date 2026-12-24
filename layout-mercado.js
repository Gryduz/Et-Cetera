// Layout compartilhado entre o editor e o jogo.
// Traça a partir das bordas dos nós, evitando outros itens na grade.
function rotaConexaoArvore(posicoes, origemId, destinoId, tamanho, passo, deslocamentoX, deslocamentoY, lado) {
    const origem=posicoes.get(origemId), destino=posicoes.get(destinoId);
    if (!origem || !destino) return [];
    const lados={cima:[0,-1],direita:[1,0],baixo:[0,1],esquerda:[-1,0]};
    const direcoes=[[1,0],[0,1],[-1,0],[0,-1]];
    const dx=destino.x-origem.x, dy=destino.y-origem.y;
    const preferida=lados[lado] || (Math.abs(dx)>=Math.abs(dy) ? [Math.sign(dx),0] : [0,Math.sign(dy)]);
    const chave=(x,y)=>x+','+y;
    const ocupadas=new Set([...posicoes].filter(([id])=>id!==origemId&&id!==destinoId).map(([,p])=>chave(p.x,p.y)));
    const pontos=[...posicoes.values()];
    const minX=Math.min(...pontos.map(p=>p.x))-2,maxX=Math.max(...pontos.map(p=>p.x))+2;
    const minY=Math.min(...pontos.map(p=>p.y))-2,maxY=Math.max(...pontos.map(p=>p.y))+2;
    const primeiro=[origem.x+preferida[0],origem.y+preferida[1]];
    const fila=[primeiro], anterior=new Map([[chave(...primeiro),null]]);
    let encontrado=false;
    for(let i=0;i<fila.length;i++){
        const [x,y]=fila[i], k=chave(x,y);
        if(ocupadas.has(k)) continue;
        if(x===destino.x&&y===destino.y){encontrado=true;break;}
        for(const [vx,vy] of direcoes){
            const nx=x+vx,ny=y+vy,nk=chave(nx,ny);
            if(nx<minX||nx>maxX||ny<minY||ny>maxY||ocupadas.has(nk)||nk===chave(origem.x,origem.y)||anterior.has(nk))continue;
            anterior.set(nk,k);fila.push([nx,ny]);
        }
    }
    if(!encontrado)return [];
    const caminho=[];
    for(let k=chave(destino.x,destino.y);k!==null;k=anterior.get(k))caminho.unshift(k.split(',').map(Number));
    caminho.unshift([origem.x,origem.y]);
    const centro=([x,y])=>[deslocamentoX+x*passo+tamanho/2,deslocamentoY+y*passo+tamanho/2];
    const rota=caminho.map(centro);
    for(const [i,j] of [[0,1],[rota.length-1,rota.length-2]]){
        const p=rota[i],q=rota[j];
        p[0]+=Math.sign(q[0]-p[0])*tamanho/2;p[1]+=Math.sign(q[1]-p[1])*tamanho/2;
    }
    return rota;
}
function caminhoConexaoMercado(a,b,tamanho,lado) {
    const meio=tamanho/2, ax=a.x+meio, ay=a.y+meio, bx=b.x+meio, by=b.y+meio;
    const vetores={cima:[0,-1],direita:[1,0],baixo:[0,1],esquerda:[-1,0]};
    const [dx,dy]=vetores[lado]|| (Math.abs(bx-ax)>Math.abs(by-ay) ? [Math.sign(bx-ax),0] : [0,Math.sign(by-ay)||-1]);
    const inicio=[ax+dx*meio,ay+dy*meio];
    const horizontal=Math.abs(bx-ax)>=Math.abs(by-ay);
    const fim=horizontal ? [bx-Math.sign(bx-ax)*meio,by] : [bx,by-(Math.sign(by-ay)||1)*meio];
    if(dx) {
        const trilho=ax+dx*(meio+24);
        return [inicio,[trilho,ay],[trilho,fim[1]],fim];
    }
    const trilho=ay+dy*(meio+24);
    return [inicio,[ax,trilho],[fim[0],trilho],fim];
}
function calcularLayoutMercado(itensDoMapa, dadosFamiliaItem, requisitosDesbloqueioItem, posicoesManuais = {}) {
    const direcoes = {
        cursor: [0, -1], engrenagem: [1, 0], "túnel da carpa": [0, -1], vendedor: [-1, 0]
    };
    const posicoesGrade = new Map();
    const ocupadas = new Set();
    const direcaoItem = new Map();
    const reservar = (item, x, y) => {
        ocupadas.add(x + "," + y); posicoesGrade.set(item.id, {x, y});
    };
    const familia = item => dadosFamiliaItem(item.nome).familia;
    const nivel = item => dadosFamiliaItem(item.nome).nivel;
    const ordenar = (a,b) => nivel(a)-nivel(b) || (Number(a.preco)||0)-(Number(b.preco)||0);
    const cursor = itensDoMapa.filter(item => familia(item) === "cursor")
        .sort((a,b) => Number(Boolean(b.itemInicial))-Number(Boolean(a.itemInicial)) ||
            Number(dadosFamiliaItem(a.nome).temNumeral)-Number(dadosFamiliaItem(b.nome).temNumeral) ||
            ordenar(a,b) || a.id.localeCompare(b.id))[0];
    if (cursor) reservar(cursor, 0, 0);
    // Os quatro ramos principais partem sempre do centro.
    const bases = new Map();
    for (const [nome, [dx,dy]] of Object.entries(direcoes)) {
        if (nome === "túnel da carpa") continue;
        const base = itensDoMapa.filter(item => familia(item) === nome && item !== cursor)
            .sort((a,b) => (nome === "cursor" ? nivel(a)-nivel(b) : ordenar(a,b)) || a.id.localeCompare(b.id))[0];
        if (!base) continue;
        reservar(base, dx, dy);
        direcaoItem.set(base.id, [dx,dy]);
        bases.set(nome, base);
    }
    const cursorII = bases.get("cursor");
    const tunelBase = itensDoMapa.filter(item => familia(item) === "túnel da carpa")
        .sort((a,b) => ordenar(a,b) || a.id.localeCompare(b.id))[0];
    if (cursorII && tunelBase) {
        const origem = posicoesGrade.get(cursorII.id);
        reservar(tunelBase, origem.x + 1, origem.y - 1);
        direcaoItem.set(tunelBase.id, [0,-1]);
    }
    if (cursor) direcaoItem.set(cursor.id, [0,-1]);
    const todosPorId = new Map(itensDoMapa.map(item => [item.id,item]));
    const pais = new Map();
    for (const base of bases.values()) if (cursor) pais.set(base.id, cursor.id);
    if (cursorII && tunelBase) pais.set(tunelBase.id, cursorII.id);
    for (const item of itensDoMapa) {
        if (posicoesGrade.has(item.id)) continue;
        const requisitos = requisitosDesbloqueioItem(item).filter(id => todosPorId.has(id) && id !== item.id);
        const anteriorFamilia = requisitos.find(id => familia(todosPorId.get(id)) === familia(item));
        const requisitoDeRamo = requisitos.find(id => id !== cursor?.id && direcoes[familia(todosPorId.get(id))]);
        const outroRequisito = requisitos.find(id => id !== cursor?.id);
        pais.set(item.id, anteriorFamilia || requisitoDeRamo || outroRequisito || requisitos[0] || cursor?.id);
    }
    const filhos = new Map();
    for (const [id,pai] of pais) {
        // Os quatro primeiros itens já têm posição fixa ao redor do Cursor.
        if (posicoesGrade.has(id)) continue;
        if (!filhos.has(pai)) filhos.set(pai, []);
        filhos.get(pai).push(id);
    }
    for (const grupo of filhos.values()) grupo.sort((a,b) => ordenar(todosPorId.get(a),todosPorId.get(b)) || a.localeCompare(b));
    const posicionarFilhos = pai => {
        const origem = posicoesGrade.get(pai);
        const direcao = direcaoItem.get(pai);
        if (!origem || !direcao) return;
        const [dx,dy] = direcao, px = -dy, py = dx;
        const grupo = filhos.get(pai) || [];
        const desvios = grupo.length === 1 ? [0] : grupo.length % 2 ? [0,-1,1] : [-1,1];
        for (let n=2;desvios.length<grupo.length;n++) desvios.push(-n,n);
        grupo.forEach((id,i) => {
            const desvio = desvios[i];
            let distancia = 1;
            let x = origem.x + dx*distancia + px*desvio, y = origem.y + dy*distancia + py*desvio;
            while (ocupadas.has(x + "," + y)) {
                distancia++;
                x = origem.x + dx*distancia + px*desvio; y = origem.y + dy*distancia + py*desvio;
            }
            reservar(todosPorId.get(id),x,y);
            direcaoItem.set(id,[dx,dy]);
        });
        grupo.forEach(posicionarFilhos);
    };
    for (const id of [...posicoesGrade.keys()]) posicionarFilhos(id);
    // Itens sem caminho válido continuam acessíveis em uma ramificação adicional.
    for (const item of itensDoMapa) if (!posicoesGrade.has(item.id)) {
        let x=1, y=1;
        while (ocupadas.has(x + "," + y)) x++;
        reservar(item,x,y); direcaoItem.set(item.id,[1,0]);
    }

    for (const item of itensDoMapa) {
        const p = posicoesManuais?.[item.id];
        if (item === cursor || !p || !Number.isInteger(p.x) || !Number.isInteger(p.y)) continue;
        posicoesGrade.set(item.id, {x:p.x,y:p.y});
        const pai = posicoesGrade.get(pais.get(item.id));
        if (pai) {
            const dx=p.x-pai.x, dy=p.y-pai.y;
            if (dx || dy) direcaoItem.set(item.id, Math.abs(dx)>=Math.abs(dy) ? [Math.sign(dx),0] : [0,Math.sign(dy)]);
        }
    }
    return {posicoesGrade, direcaoItem, ocupadas: new Set([...posicoesGrade.values()].map(p => p.x+","+p.y)), pais, cursor};
}


