import express from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import cookieParser from "cookie-parser"
import helmet from "helmet";
import rateLimit from "express-rate-limit"
import mysql from "mysql2/promise";
import "dotenv/config";
import multer from 'multer';
import fs from "node:fs";

import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const raizProjeto = path.resolve(__dirname, "..");

const TEMPO_SESSAO = 15;
const PORT = process.env.PORT || 3000;

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("Faltou criar o segredo JWT")
}

app.use(express.json());
app.use(cookieParser());
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            scriptSrc: [
                "'self'",
                "https://unpkg.com",
                "https://cdn.jsdelivr.net"
            ],
            styleSrc: [
                "'self'",
                "'unsafe-inline'",
                "https://unpkg.com",
                "https://cdnjs.cloudflare.com"
            ],
            fontSrc: [
                "'self'",
                "data:",
                "https://cdnjs.cloudflare.com"
            ]
        }
    }
}));

app.use(
    "/admin-assets",
    express.static(path.join(raizProjeto, "paginasAdmin"))
);

 
const upload = multer({
    storage: multer.memoryStorage()
})

const ssl = {
    ca: fs.readFileSync(
        new URL("./certs/ca.pem", import.meta.url)
    ),
    rejectUnauthorized: true
};

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    port: Number(process.env.DB_PORT),
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: ssl,
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0
});


async function consultar(sql, valores = []) {
    const [resultado] = await pool.execute(sql, valores);
    return resultado;
}

const TEMPO_COOKIE = 60 * 1000
 
const opcoesCookies = {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: TEMPO_COOKIE * 60 * 1000
}
 
function admin (res, usuario) {
    const token = jwt.sign(
    { sub: String(usuario.id), cargo: 'admin' },
    process.env.JWT_SECRET,
    { expiresIn: `${TEMPO_COOKIE}m` }
    )  
    res.cookie("acess_tokenADM", token, opcoesCookies)
}
 
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("Ausência do JWT segredo")
}

async function inicializarBanco() {
    await consultar(`
        CREATE TABLE IF NOT EXISTS ADM(
            id int auto_increment primary key,
            usuario varchar(100) not null UNIQUE,
            senhaHash varchar(100) not null
        )`
    )

    await consultar(`
            CREATE TABLE IF NOT EXISTS galeria(
            id int auto_increment primary key,
            img longblob not null,
            tipoMime varchar(100) not null
        )`
    )
    await admindb();
}
 
app.post("/api/sairAdm", (req, res) => {
    res.clearCookie("acess_tokenADM", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production"
    });
    res.json({
        mensagem: "Você saiu do painel do administrador"
    });
});
app.post("/api/admCozinheiro", async (req, res) => {
    try {
        const {usuario, senha} = req.body;
 
        if(!usuario || !senha) {
            return res.status(400).json({erro: "Preencha todos os campos"})
        }

        const sql = "SELECT * FROM ADM WHERE usuario = ?"
        const resultado = await consultar(sql, [
            usuario.trim().toLowerCase()
        ])
        if (resultado.length === 0) {
            return res.status(401).json({
                erro: "Usuário não compatível"
            })
        }
        const senhaVerify = await bcrypt.compare(
            senha,
            resultado[0].senhaHash
        )
        if (!senhaVerify) {
            return res.status(401).json({erro: "Senha incorreta"})
        }
        admin(res, resultado[0])
        return res.json({mensagem: "Você entrou no painel do administrador com sucesso!"})
    } catch (erro) {
        console.error(erro)
        return res.status(500).json({erro: "Erro interno no servidor"})
    }
})
 
function requerAdmin(req, res, next) {
    const token = req.cookies.acess_tokenADM;
 
    if (!token) {
        return res.status(401).json({ erro: "Faça login." });
    }
 
    try {
        const JwtVerificar = jwt.verify(token, process.env.JWT_SECRET);
        if (JwtVerificar.cargo !== "admin") {
            return res.status(403).json({ erro: "Acesso negado." });
        }
        req.idAdmin = Number(JwtVerificar.sub);
        next();
 
    } catch {
        return res.status(401).json({ erro: "Faça login novamente." });
    }
}

const paginasAdmin = [
    '/admin.html'
];

paginasAdmin.forEach((pagina) => {
    app.get(pagina, requerAdmin, (req, res) => {
        res.sendFile(pagina.slice(1), {
            root: "paginasAdmin"
        });
    });
});

async function buscarADMID(id) {
    const resultado = await consultar(
        "SELECT id, usuario FROM ADM WHERE id = ?",
        [id]
    )
    return resultado[0];
}

app.use(express.static("public"));
 
app.get("/api/ADM", requerAdmin, async (req, res) => {
    try {
        const adm = await buscarADMID(req.idAdmin);
        if (!adm) {
            return res.status(401).json({ erro: "ADM não encontrado." });
        }
        res.json({ adm });
    } catch (erro) {
        res.status(500).json({ erro: "Erro interno do servidor." });
    }
});

 async function admindb() {
    const usuario = 'daniel123'
    const senha = 'daniel123'
    const senhaHash = await bcrypt.hash(senha, 10)
await consultar(`
    INSERT INTO ADM (usuario, senhaHash)
    SELECT ?, ?
    WHERE NOT EXISTS (
        SELECT 1 FROM ADM WHERE usuario = ?
    )
`, [usuario, senhaHash, usuario]);
 }


/*--------------------adicionar imagem-------------------------- */
app.post('/api/admin/adicionarImg/', requerAdmin, upload.single('img'), async(req, res)=>{
    try{
        const img = req.file;
        if(!img){
            return res.status(400).json({
                erro: 'Preencha todos os campos.'
            })
        };
        await consultar(`
            INSERT INTO galeria (img, tipoMime)
            VALUES (?, ?)
            `, [img.buffer, img.mimetype])
        res.status(201).json({mensagem: 'publicação de imagem realizada com sucesso'})
    }
    catch(erro){
        res.status(400).json({
            erro: 'erro na conexão no mysql'
        })
    }
})

/*----------------------buscar ID imagem------------------------- */

app.get('/api/buscarImagem/', async(req, res)=>{
    try{
        const resultado = await consultar(`
        SELECT id FROM galeria
    `)
    console.log(resultado)
    res.json(resultado)
    }
    catch(erro){
        res.status(500).json({ erro: 'Erro ao consultar o banco' });
    }
})

/*-----------------buscar a imagem */

app.get('/api/imagem/:id', async (req, res) =>{
    try {
        const id = req.params.id;
        const resultado = await consultar(
            'SELECT img, tipoMime FROM galeria WHERE id = ?',
            [id]
        );
        if (resultado.length === 0 || !resultado[0].img) {
            return res.status(404).json({
                erro: 'Imagem não encontrada.'
            });
        }
        res.set('Content-Type', resultado[0].tipoMime);
        res.send(resultado[0].img);
    }
    catch(erro){
        console.error(erro);
        res.status(500).json({
            erro: 'Erro ao buscar imagem.'
        });
    }
})

/*-----------------------exluir immagem banco------------------------- */

app.get('/api/buscarImagem/adm/', async(req, res)=>{
    try{
        const resultado = await consultar(`
        SELECT id FROM galeria
    `)
    console.log(resultado)
    res.json(resultado)
    }
    catch(erro){
        res.status(500).json({ erro: 'Erro ao consultar o banco' });
    }
})


app.get('/api/imagem/adm/:id', async (req, res) =>{
    try {
        const id = req.params.id;
        const resultado = await consultar(
            'SELECT img, tipoMime FROM galeria WHERE id = ?',
            [id]
        );
        if (resultado.length === 0 || !resultado[0].img) {
            return res.status(404).json({
                erro: 'Imagem não encontrada.'
            });
        }
        res.set('Content-Type', resultado[0].tipoMime);
        res.send(resultado[0].img);
    }
    catch(erro){
        console.error(erro);
        res.status(500).json({
            erro: 'Erro ao buscar imagem.'
        });
    }
})

app.post('/api/excluir/imagem',requerAdmin,  async (req,res) =>{
    try{
        const id = req.body.id;
        await consultar(`
            DELETE FROM galeria WHERE id = ?
        `, [id])
        res.status(201).json({
            mensagem: 'imagem excluída do banco de dados'
        })
    }
    catch(erro){
        res.status(500).json({
            erro: 'erro ao excluir imagem'
        })
    }
})


inicializarBanco()
.then(() => {
        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Servidor rodando na porta ${PORT}`);
        });
    })
    .catch((erro) => {
        console.error("Erro ao inicializar banco:", erro);
    });