require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const fs = require('fs');
const Groq = require('groq-sdk');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'db.json');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let db = { users: [], characters: [], games: {} };

if (fs.existsSync(DB_FILE)) {
    try {
        const data = fs.readFileSync(DB_FILE, 'utf8');
        db = { ...db, ...JSON.parse(data) };
        if (!db.users) db.users = [];
    } catch (err) { console.error("Error DB", err); }
}

function saveDB() { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2)); }
function getUserId(req) { return req.headers['x-user-id']; }

// --- AUTH ---
app.post('/api/auth/register', (req, res) => {
    const { username, password } = req.body;
    if (db.users.find(u => u.username === username)) return res.status(400).json({ error: "Existe" });
    const newUser = { id: Date.now().toString(), username, password };
    db.users.push(newUser); saveDB(); res.json(newUser);
});

app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body;
    const user = db.users.find(u => u.username === username && u.password === password);
    if (!user) return res.status(401).json({ error: "Credenciales mal" });
    res.json(user);
});

// --- PERSONAJES ---
app.get('/api/characters', (req, res) => {
    const uid = getUserId(req);
    if (!uid) return res.status(401).json({ error: "Auth requerida" });
    res.json(db.characters.filter(c => c.ownerId === uid));
});

app.post('/api/characters', (req, res) => {
    const uid = getUserId(req);
    if (!uid) return res.status(401).json({ error: "Auth requerida" });
    const { name, race, class: cClass } = req.body;
    const newChar = { id: Date.now().toString(), ownerId: uid, name, race, class: cClass };
    db.characters.push(newChar); saveDB(); res.json(newChar);
});

// --- PARTIDAS ---
app.get('/api/games', (req, res) => {
    const uid = getUserId(req);
    if (!uid) return res.status(401).json({ error: "Auth requerida" });
    const list = Object.values(db.games).filter(g => g.ownerId === uid).map(g => ({
        id: g.id, title: g.title, partyName: g.partyName,
        members: g.characters.map(c => c.name).join(", "), date: g.date
    })).sort((a,b) => new Date(b.date) - new Date(a.date));
    res.json(list);
});

app.get('/api/games/:id', (req, res) => {
    const uid = getUserId(req);
    const game = db.games[req.params.id];
    if (!game || game.ownerId !== uid) return res.status(404).json({ error: "No encontrada" });
    res.json(game);
});

// NUEVO: Borrar partida
app.delete('/api/games/:id', (req, res) => {
    const uid = getUserId(req);
    const gameId = req.params.id;
    const game = db.games[gameId];

    // Verificar que la partida existe y pertenece al usuario
    if (!game || game.ownerId !== uid) {
        return res.status(404).json({ error: "No se puede borrar: Partida no encontrada o sin permiso" });
    }

    delete db.games[gameId];
    saveDB();
    res.json({ success: true });
});

const DM_INSTRUCTIONS = `
Eres un Dungeon Master (DM) experto en Dungeons & Dragons 5ª Edición.
Tu trabajo NO es escribir una novela, sino DIRIGIR UN JUEGO.
REGLAS ABSOLUTAS:
1. NO ASUMAS EL ÉXITO en acciones arriesgadas.
2. PIDE TIRADAS: Dile al jugador qué dado tirar y qué habilidad usar (DC).
3. GESTIONA LOS PUNTOS DE GOLPE (HP).
4. SÉ IMPARCIAL con los resultados de los dados.
`;

app.post('/api/games', async (req, res) => {
    const uid = getUserId(req);
    if (!uid) return res.status(401).json({ error: "Auth requerida" });
    const { title, partyName, characterIds } = req.body;
    
    const chars = db.characters.filter(c => characterIds.includes(c.id) && c.ownerId === uid);
    const partyDesc = chars.map(c => `- ${c.name} (${c.race} ${c.class})`).join('\n');
    
    const systemContext = `
    ${DM_INSTRUCTIONS}
    ESTA AVENTURA: "${title}".
    GRUPO: "${partyName}".
    INTEGRANTES:
    ${partyDesc}
    INICIO: Saluda a ${partyName}. Describe dónde empiezan y PREGUNTA qué hacen.
    `;

    const newGame = {
        id: Date.now().toString(), ownerId: uid, title, partyName,
        characters: chars, systemPrompt: systemContext, date: new Date(),
        historyA: [], historyB: []
    };

    try {
        const trigger = "Comienza la sesión. Describe la escena inicial.";
        const [rA, rB] = await Promise.all([
            groq.chat.completions.create({
                messages: [{ role: "system", content: systemContext }, { role: "user", content: trigger }],
                model: "llama-3.1-8b-instant"
            }),
            groq.chat.completions.create({
                messages: [{ role: "system", content: systemContext }, { role: "user", content: trigger }],
                model: "llama-3.3-70b-versatile"
            })
        ]);
        newGame.historyA.push({ role: 'assistant', content: rA.choices[0]?.message?.content });
        newGame.historyB.push({ role: 'assistant', content: rB.choices[0]?.message?.content });
    } catch (e) { console.error(e); }

    db.games[newGame.id] = newGame; saveDB();
    res.json({ gameId: newGame.id });
});

app.post('/api/turn', async (req, res) => {
    const uid = getUserId(req);
    const { gameId, userAction } = req.body;
    const game = db.games[gameId];
    if (!game || game.ownerId !== uid) return res.status(404).json({ error: "Error" });

    game.date = new Date();
    const callGroq = async (model, hist, prompt) => {
        try {
            const comp = await groq.chat.completions.create({
                messages: [{ role: "system", content: game.systemPrompt }, ...hist, { role: "user", content: prompt }],
                model: model, temperature: 0.7
            });
            return comp.choices[0]?.message?.content || "...";
        } catch (e) { return `Error API: ${e.message}`; }
    };

    const [ansA, ansB] = await Promise.all([
        callGroq("llama-3.1-8b-instant", game.historyA, userAction),
        callGroq("llama-3.3-70b-versatile", game.historyB, userAction)
    ]);

    game.historyA.push({ role: 'user', content: userAction }, { role: 'assistant', content: ansA });
    game.historyB.push({ role: 'user', content: userAction }, { role: 'assistant', content: ansB });
    saveDB();
    res.json({ geminiReply: ansA, groqReply: ansB });
});

app.listen(PORT, () => { console.log(`Servidor D&D corriendo en ${PORT}`); });