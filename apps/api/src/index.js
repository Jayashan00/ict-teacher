// Starts the API on your computer or a normal server. (On Vercel, api/index.js
// at the top of the project hands requests to the same app instead.)
import app from './app.js';

const PORT = Number(process.env.PORT) || 4000;
app.listen(PORT, () => console.log(`API ready on http://localhost:${PORT}`));
