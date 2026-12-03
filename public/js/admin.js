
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
