import 'dotenv/config';
import app from './app.js';

// Auth tokens can't be verified without the shared secret; refuse to run
// rather than silently accepting unverified tokens.
if (!process.env.JWT_SECRET) {
    console.error('Fatal: JWT_SECRET is not set. Set it to the same value the Sayback site uses.');
    process.exit(1);
}

const PORT = process.env.PORT || 5001;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

app.get('/', (req, res) => {
    res.status(200).json({ message: 'Server is running!' });
})
