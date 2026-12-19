export default function Card({ children, hover = false, className = '', style = {} }) {
  return (
    <div
      className={`apple-card ${hover ? 'apple-card-hover' : ''} ${className}`.trim()}
      style={style}
    >
      {children}
    </div>
  );
}
