// Step 1: is anyone hurt? Big yes/no, then either emergency calls
// or a short safety checklist.
export default function SafetyStep({ answer, onAnswer }) {
  return (
    <section className="safety">
      <p className="question">האם מישהו נפגע?</p>
      <div className="yes-no">
        <button
          type="button"
          className={`choice ${answer === 'yes' ? 'selected danger' : ''}`}
          onClick={() => onAnswer('yes')}
          aria-pressed={answer === 'yes'}
        >
          כן
        </button>
        <button
          type="button"
          className={`choice ${answer === 'no' ? 'selected ok' : ''}`}
          data-answer="no"
          onClick={() => onAnswer('no')}
          aria-pressed={answer === 'no'}
        >
          לא
        </button>
      </div>

      {answer === 'yes' && (
        <div className="emergency">
          <p className="emergency-title">לחייג עכשיו:</p>
          <a className="call-button mda" href="tel:101">
            <span aria-hidden="true">🚑</span> מד"א – 101
          </a>
          <a className="call-button police" href="tel:100">
            <span aria-hidden="true">🚓</span> משטרה – 100
          </a>
          <a className="call-button fire" href="tel:102">
            <span aria-hidden="true">🚒</span> כבאות – 102
          </a>
          <p className="warning">כשיש פצועים: לא להזיז את הרכבים ולחכות למשטרה.</p>
        </div>
      )}

      {answer === 'no' && (
        <div className="checklist">
          <p className="checklist-title">איזה מזל. עכשיו לשמור על עצמנו:</p>
          <ul>
            <li>להדליק אורות מצוקה (המשולש האדום ברכב)</li>
            <li>ללבוש אפוד זוהר</li>
            <li>להציב משולש אזהרה מאחורי הרכב</li>
            <li>לצאת מהכביש ולעמוד במקום בטוח</li>
          </ul>
          <a className="call-button police small" href="tel:100">
            <span aria-hidden="true">🚓</span> צריך משטרה? 100
          </a>
        </div>
      )}
    </section>
  )
}
