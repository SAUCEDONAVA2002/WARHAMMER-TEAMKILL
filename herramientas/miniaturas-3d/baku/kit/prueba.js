import * as K from './base.js';
K.inicio();
K.pieza('cuerpo', () => { K.organico('skin', () => { K.capsula([0,0,0.2],[0,0,0.8],0.2,0.3,'skin'); K.capsula([0.2,0,0.8],[0.6,0,0.3],0.1,0.08,'skin'); }); K.box(0.2,0.2,0.2,[0,-0.3,0.7],'armor'); });
K.ancla('mano_d.rifle',[0.1,0.2,0.3],[10,20,30]);
return await K.exporta(ba,'prueba');
