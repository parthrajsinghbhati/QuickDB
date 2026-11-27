export const isTokenValid = (token: string | null) => {
    if (!token) return false;
    try {
        const payloadBase64 = token.split('.')[1];
        if (!payloadBase64) return false;
        const decodedJson = atob(payloadBase64.replace(/-/g, '+').replace(/_/g, '/'));
        const payload = JSON.parse(decodedJson);
        const exp = payload.exp;
        
        if (!Number.isFinite(exp) || typeof payload.jti !== 'string') return false;
        
        if (Date.now() >= exp * 1000) {
            return false;
        }
        return true;
    } catch {
        return false;
    }
};

export const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
};
