import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { verProducto, formatoPrecio } from '../api';
import { useApp } from '../context/AppContext';

// pantalla con el detalle de un producto
export default function Producto() {
  const { id } = useParams();
  const { usuario, agregarAlCarrito } = useApp();
  const [producto, setProducto] = useState(null);
  const [cantidad, setCantidad] = useState(1);
  const [talla, setTalla] = useState(null);
  const [error, setError] = useState('');
  const [agregado, setAgregado] = useState(false);

  useEffect(() => {
    verProducto(id)
        .then((p) => setProducto(p))
        .catch((err) => setError(err.message));
  }, [id]);

  // solo lo agrega al carrito, el pedido se hace hasta que lo confirmas en el carrito
  function agregar() {
    if (!talla) return setError('Elige una talla');
    if (cantidad < 1 || cantidad > talla.stock) return setError('Solo hay ' + talla.stock + ' en talla ' + talla.size);
    setError('');
    agregarAlCarrito(producto, Number(cantidad), talla.size);
    setAgregado(true);
  }

  if (!producto) return error ? <p className="mensaje error">{error}</p> : <p>Cargando...</p>;

  // lo que se puede comprar es lo que hay en las tallas
  let disponibles = 0;
  (producto.stockBySize || []).forEach((t) => (disponibles += t.stock));

  return (
      <div className="detalle">
        <div className="foto">
          {producto.imageUrl ? <img src={producto.imageUrl} alt={producto.name} /> : 'Imagen'}
        </div>

        <div>
          <Link to="/catalogo" className="nota">Volver al catálogo</Link>
          <h1>{producto.name}</h1>
          <p className="nota">{producto.description}</p>
          <p className="precio grande">{formatoPrecio(producto.price)}</p>
          <p>{disponibles > 0 ? disponibles + ' disponibles' : 'Agotado'}</p>

          {/* botones de tallas, las que no tienen stock salen deshabilitadas */}
          <p>Talla:</p>
          <div className="tallas-botones">
            {(producto.stockBySize || []).map((t) => (
                <button
                    key={t.size}
                    type="button"
                    disabled={t.stock === 0}
                    className={talla && talla.size === t.size ? 'talla activa' : 'talla'}
                    onClick={() => {
                      setTalla(t);
                      setCantidad(1);
                    }}
                >
                  {t.size}
                </button>
            ))}
          </div>
          {talla && <p className="nota">{talla.stock} disponibles en talla {talla.size}</p>}

          {disponibles > 0 && !usuario && (
              <Link to="/login" className="btn">Inicia sesión para comprar</Link>
          )}

          {disponibles > 0 && usuario && usuario.role !== 'admin' && (
              <div className="fila">
                <input type="number" min="1" max={talla ? talla.stock : 1} value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
                <button className="btn" onClick={agregar}>Agregar al carrito</button>
              </div>
          )}

          {error && <p className="mensaje error">{error}</p>}
          {agregado && <p className="mensaje ok">Se agregó al carrito. Para confirmar tu pedido abre el carrito de arriba.</p>}
        </div>
      </div>
  );
}