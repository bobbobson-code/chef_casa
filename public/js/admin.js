
async function loadADM() {
    const resposta = await fetch("/api/ADM");
    if (!resposta.ok) {
        location.href = "index.html";
    }
}
loadADM();

const buttonSair = document.getElementById("logoutButtonSairAdmin");
buttonSair.addEventListener("click", async () => {
    await fetch("/api/sairAdm", {
        method: "POST"
    });
    location.href = "index.html"
})


/*--------------------------------------adicionar imagem-------------------- */

const adicionarImagem = document.getElementById('adicionarImg');
adicionarImagem.addEventListener('submit', async(e)=>{
    e.preventDefault();

    const img = document.getElementById('img').files[0];
    const dados = new FormData();
    dados.append('img', img);
    try{
        const resp = await fetch('/api/admin/adicionarImg/', {
            method: 'POST',
            body: dados
        })
        const resultado = await resp.json();
        if(!resp.ok){
            throw new Error('erro')
        }
        alert(resultado.mensagem)
    }
    catch(erro){
        alert('erro ao acessar a rota, catch')
    }
})


/*----------------------------------excluir imagem-----------------------*/


const divGaleria = document.getElementById('divGaleriaAdm');
divGaleria.addEventListener('click', (e) => {
    const botao = e.target.closest('[data-excluir-id]');

    if (!botao) return;

    const id = Number(botao.dataset.excluirId);

    excluirImagem(id);
});
divGaleria.innerHTML ='';
async function buscarImg(){
    try{
        const resp = await fetch('/api/buscarImagem/adm/');
        const dados = await resp.json();
        if (!resp.ok) {
            throw new Error(dados.erro);
        }
        for(let i=0; i<dados.length; i++){
            let srcImagem;
            srcImagem = `/api/imagem/adm/${dados[i].id}`;
            divGaleria.innerHTML += `
                <div class="imagem">
                    <img src="${srcImagem} " alt="imagem">
                    <button type="button" data-excluir-id="${dados[i].id}">Excluir</button>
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

async function excluirImagem(id){
    try{
        const resp = await fetch('/api/excluir/imagem', {
            method: 'POST',
            headers: {'Content-Type':'application/json'},
            body: JSON.stringify({ id: id })
        })
        const dados = await resp.json();
        console.log(dados.mensagem);
        alert('imagem excluída com sucesso')
        await buscarImg();
    }
    catch(erro){
        console.log(erro);
        alert('caiu no catch')
    }
}