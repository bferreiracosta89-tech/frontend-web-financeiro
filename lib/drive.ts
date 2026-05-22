export async function getDriveToken() { return null; }
export async function requestDriveToken() { throw new Error('Google Drive desativado nesta versão estabilizada.'); }
export async function backupToDrive() { throw new Error('Google Drive desativado nesta versão estabilizada.'); }
export async function maybeDailyBackup() { return; }
