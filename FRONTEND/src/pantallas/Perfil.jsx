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
    const [confirmando, setConfirmando] = useState(false);

    // si no cambio nada no dejamos guardar
    const sinCambios = name === usuario.name && email === usuario.email;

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
        try {
            await api.borrarCuenta();
            setCarrito([]);
            cerrarSesion();
            navigate('/');
        } catch (err) {
            setConfirmando(false);
            setError(err.message);
        }
    }

    return (
        <div className="perfil">
            {/* arriba sale la inicial del nombre como foto */}
            <div className="perfil-cabecera">
                <div className="avatar">{usuario.name.charAt(0)}</div>
                <div>
                    <h1>{usuario.name}</h1>
                    <p className="nota">{usuario.email}</p>
                    <span className="rol">{usuario.role === 'admin' ? 'Administrador' : 'Cliente'}</span>
                </div>
            </div>

            <form className="panel" onSubmit={guardar}>
                <h2>Mis datos</h2>
                <label>Nombre</label>
                <input value={name} onChange={(e) => setName(e.target.value)} required />
                <label>Correo</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

                {mensaje && <p className="mensaje ok">{mensaje}</p>}
                {error && <p className="mensaje error">{error}</p>}

                <button className="btn ancho" disabled={sinCambios}>Guardar cambios</button>
            </form>

            {/* el admin no puede borrar su cuenta */}
            {usuario.role !== 'admin' && (
                <div className="panel zona-peligro">
                    <h2>Eliminar cuenta</h2>
                    <p className="nota">Si borras tu cuenta ya no vas a poder entrar. Tus pedidos se quedan guardados en la tienda.</p>
                    <button className="btn btn-peligro" onClick={() => setConfirmando(true)}>Eliminar mi cuenta</button>
                </div>
            )}

            {/* ventana para confirmar antes de borrar */}
            {confirmando && (
                <>
                    <div className="fondo-oscuro" onClick={() => setConfirmando(false)} />
                    <div className="ventana">
                        <h2>¿Seguro que quieres eliminar tu cuenta?</h2>
                        <p className="nota">Ya no la vas a poder recuperar.</p>
                        <div className="fila">
                            <button className="btn btn-borde" onClick={() => setConfirmando(false)}>Cancelar</button>
                            <button className="btn btn-peligro-lleno" onClick={borrar}>Sí, eliminar</button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}