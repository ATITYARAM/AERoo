import React from 'react';
function PageHeading({eyebrow,title,description,step}) { return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{step&&<div className="step-pill">STEP {step} <span>OF 3</span></div>}</div> }
export default PageHeading;
