import { useEffect, useState } from 'react';
import { misPedidos, pagarPedido, cancelarMiPedido, formatoPrecio } from '../api';

// pantalla con los pedidos del usuario que inicio sesion
export default function MisPedidos() {
    const [pedidos, setPedidos] = useState([]);
    const [error, setError] = useState('');

    function cargar() {
        misPedidos()
            .then((data) => setPedidos(data))
            .catch((err) => setError(err.message));
    }

    useEffect(() => {
        cargar();
    }, []);

    // lo manda a la pagina de pago de stripe
    async function pagar(p) {
        setError('');
        try {
            const pago = await pagarPedido(p._id);
            window.location.href = pago.url;
        } catch (err) {
            setError(err.message);
        }
    }

    async function cancelar(p) {
        if (!confirm('¿Cancelar este pedido?')) return;
        setError('');
        try {
            await cancelarMiPedido(p._id);
        } catch (err) {
            setError(err.message);
        }
        cargar();
    }

    return (
        <div>
            <h1>Mis pedidos</h1>
            {error && <p className="mensaje error">{error}</p>}
            {pedidos.length === 0 && <p className="mensaje">Todavía no tienes pedidos.</p>}

            {pedidos.map((p) => (
                <div key={p._id} className="panel pedido">
                    <div className="pedido-encabezado">
                <span>
              Pedido del {new Date(p.createdAt).toLocaleDateString('es-MX')} <span className={'estado ' + p.status}>{p.status}</span>
            </span>
                        <strong>{formatoPrecio(p.total)}</strong>
                    </div>
                    <ul>
                        {p.items.map((item, i) => (
                            <li key={i}>
                                {item.quantity} x {item.name} {item.size && '(talla ' + item.size + ')'} - {formatoPrecio(item.price)} c/u
                            </li>
                        ))}
                    </ul>

                    {/* si no lo ha pagado puede pagarlo o cancelarlo */}
                    {p.status === 'pendiente' && (
                        <div className="fila">
                            <button className="btn btn-chico" onClick={() => pagar(p)}>Pagar</button>
                            <button className="btn btn-chico btn-borde" onClick={() => cancelar(p)}>Cancelar</button>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}