import logo from "../../assets/greenwave-logo.png";
import symbol from "../../assets/greenwave-symbol.png";

export default function Brand({ light = false }: { light?: boolean }) {
  return (
    <div className={`brand${light ? " brand-light" : ""}`}>
      <img className="brand-logo" src={logo} alt="Greenwave" />
      <img className="brand-symbol" src={symbol} alt="" aria-hidden="true" />
    </div>
  );
}
