import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { confirmarPago, formatoPrecio } from '../api';

// aqui regresa stripe despues de pagar, le pedimos al backend que revise el pago
export default function Pago() {
    const [params] = useSearchParams();
    const [pedido, setPedido] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        confirmarPago(params.get('session_id'))
            .then((res) => setPedido(res.order))
            .catch((err) => setError(err.message));
    }, [params]);

    return (
        <div className="pago centrado">
            {!pedido && !error && <p>Revisando tu pago...</p>}

            {pedido && (
                <div className="panel">
                    <div className="palomita">✓</div>
                    <h1>¡Gracias por tu compra!</h1>
                    <p className="nota">Tu pago de {formatoPrecio(pedido.total)} se completó y tu pedido ya está pagado.</p>
                    <Link to="/mis-pedidos" className="btn">Ver mis pedidos</Link>
                </div>
            )}

            {error && (
                <div className="panel">
                    <h1>No se pudo confirmar el pago</h1>
                    <p className="mensaje error">{error}</p>
                    <Link to="/mis-pedidos" className="btn">Ir a mis pedidos</Link>
                </div>
            )}
        </div>
    );
}