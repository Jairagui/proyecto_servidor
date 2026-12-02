import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as api from '../api';
import { useApp } from '../context/AppContext';

// pantalla para ver y cambiar tus datos, o borrar tu cuenta
export default function Perfil() {
    const { usuario, setUsuario, cerrarSesion, setCarrito } = useApp();
    const navigate = useNavigate();
    const [name, setName] = useState(usuario.name);
    const [email, setEmail] = useState(usuario.email);
    const [mensaje, setMensaje] = useState('');
    const [error, setError] = useState('');

    async function guardar(e) {
        e.preventDefault();
        setMensaje('');
        setError('');
        try {
            const res = await api.editarPerfil({ name, email });
            setUsuario(res.user);
            setMensaje('Tus datos se guardaron');
        } catch (err) {
            setError(err.message);
        }
    }

    async function borrar() {
        if (!confirm('¿Seguro que quieres eliminar tu cuenta? Ya no la vas a poder recuperar')) return;
        try {
            await api.borrarCuenta();
            setCarrito([]);
            cerrarSesion();
            navigate('/');
        } catch (err) {
            setError(err.message);
        }
    }

    return (
        <div className="perfil">
            <h1>Mi perfil</h1>

            <form className="panel" onSubmit={guardar}>
                <label>Nombre</label>
                <input value={name} onChange={(e) => setName(e.target.value)} required />
                <label>Correo</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

                {mensaje && <p className="mensaje ok">{mensaje}</p>}
                {error && <p className="mensaje error">{error}</p>}

                <button className="btn ancho">Guardar cambios</button>
            </form>

            {/* el admin no puede borrar su cuenta */}
            {usuario.role !== 'admin' && (
                <button className="btn btn-peligro ancho" onClick={borrar}>Eliminar mi cuenta</button>
            )}
        </div>
    );
}