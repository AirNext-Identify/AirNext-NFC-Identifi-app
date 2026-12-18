import HomePage from './HomePage';
import { StoreProvider } from '../store/StoreContext';

/**
 * "/" agora mostra a NOVA landing (pages/HomePage.tsx).
 * Mantemos o StoreProvider porque a sacola da loja é compartilhada com o resto do site e
 * a landing continua carregando sob demanda (lazy em App.tsx).
 * A landing antiga (pages/LandingPage.tsx) segue no projeto só porque a loja importa PRODUCTS/FORMATS dela.
 */
export default function LandingRoute() {
  return (
    <StoreProvider>
      <HomePage />
    </StoreProvider>
  );
}
