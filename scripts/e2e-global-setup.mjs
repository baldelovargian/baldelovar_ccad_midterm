import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';

const port = '8123';
const baseURL = `http://127.0.0.1:${port}`;
const waitForServer = async (server, startupError) => {
    const deadline = Date.now() + 30_000;
    let lastError;

    while (Date.now() < deadline) {
        if (startupError.error) {
            throw startupError.error;
        }

        if (server.exitCode !== null) {
            throw new Error(`The E2E PHP server exited with code ${server.exitCode}.`);
        }

        try {
            const response = await fetch(baseURL);
            if (response.ok) {
                return;
            }

            lastError = new Error(`The E2E server returned HTTP ${response.status}.`);
        } catch (error) {
            lastError = error;
        }

        await new Promise((resolve) => setTimeout(resolve, 200));
    }

    throw new Error(`The E2E PHP server did not become ready at ${baseURL}.`, { cause: lastError });
};

const stopServer = async (server) => {
    if (server.pid && server.exitCode === null && server.signalCode === null) {
        const exited = new Promise((resolve) => server.once('exit', resolve));
        server.kill();
        await exited;
    }
};

export default async function globalSetup() {
    const temporaryDirectory = mkdtempSync(join(tmpdir(), 'freshlane-e2e-'));
    const databasePath = join(temporaryDirectory, 'database.sqlite');
    writeFileSync(databasePath, '');

    const environment = {
        ...process.env,
        APP_ENV: 'testing',
        APP_DEBUG: 'true',
        APP_KEY: 'base64:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
        APP_URL: baseURL,
        APP_CONFIG_CACHE: join(temporaryDirectory, 'config.php'),
        DB_CONNECTION: 'sqlite',
        DB_DATABASE: databasePath,
        DB_URL: '',
        CACHE_STORE: 'array',
        SESSION_DRIVER: 'database',
        QUEUE_CONNECTION: 'sync',
        MAIL_MAILER: 'array',
        BCRYPT_ROUNDS: '4',
        E2E_TESTING: '1',
    };

    try {
        const phpBinaryResult = spawnSync('php', ['-r', 'echo PHP_BINARY;'], {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'inherit'],
        });

        if (phpBinaryResult.error || phpBinaryResult.status !== 0 || !phpBinaryResult.stdout.trim()) {
            throw phpBinaryResult.error ?? new Error('Unable to resolve the PHP executable for browser tests.');
        }

        const phpBinary = phpBinaryResult.stdout.trim();
        const migration = spawnSync(phpBinary, ['artisan', 'migrate:fresh', '--seed', '--seeder=E2eTestSeeder', '--force'], {
            env: environment,
            stdio: 'inherit',
        });

        if (migration.error || migration.status !== 0) {
            throw migration.error ?? new Error(`E2E database migration failed with exit code ${migration.status}.`);
        }

        const server = spawn(phpBinary, ['-S', `127.0.0.1:${port}`, '-t', 'public', 'scripts/e2e-router.php'], {
            env: environment,
            stdio: 'inherit',
        });
        const startupError = { error: null };
        server.once('error', (error) => {
            startupError.error = error;
        });

        try {
            await waitForServer(server, startupError);
        } catch (error) {
            await stopServer(server);
            throw error;
        }

        return async () => {
            try {
                await stopServer(server);
            } finally {
                rmSync(temporaryDirectory, { recursive: true, force: true });
            }
        };
    } catch (error) {
        rmSync(temporaryDirectory, { recursive: true, force: true });
        throw error;
    }
}
