const form = document.getElementById("formAdm");
 
form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const usuario = document.getElementById("usuario").value;
    const senha = document.getElementById("senha").value;
    const dados = {
        senha: senha,
        usuario: usuario
    };
    try {
        const resposta = await fetch("/api/admCozinheiro", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(dados)
        })
        const resultado = await resposta.json();
        if (!resposta.ok) {
            throw new Error(resultado.erro)
        }
        alert(resultado.mensagem)
        window.location.href = "admin.html";
        form.reset();
    } catch (erro) {
        alert(erro.message)
    }
})

const olho = document.getElementById("olho");
if (olho) {
    olho.addEventListener("click", mostrarSenha);
}
function mostrarSenha() {
    let senha = document.getElementById("senha");
    let olho = document.getElementById("olho");
    if (senha.type === "password") {
        senha.type = "text";
        olho.innerHTML = '<p>👀</p>';
    } else {
        senha.type = "password";
        olho.innerHTML = '<p>🫣</p>';
    }
}