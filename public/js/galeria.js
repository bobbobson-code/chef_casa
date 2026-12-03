const divGaleria = document.getElementById('div-galeria');
divGaleria.innerHTML = '';

async function buscarImg(){
    try{
        const resp = await fetch('/api/buscarImagem/');
        const dados = await resp.json();
        if (!resp.ok) {
            throw new Error(dados.erro);
        }
        for(let i=0; i<dados.length; i++){
            let srcImagem;
            srcImagem = `/api/imagem/${dados[i].id}`;
            divGaleria.innerHTML += `
                <div class="imagem">
                    <img src="${srcImagem} " alt="imagem">
                </div>
            `
        }
    }
    catch(erro){
        console.log(erro);
        alert('erro, caiu no catch')
    }
}
 
buscarImg();