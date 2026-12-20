// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
export default {
  ui: {
    notice: 'Traducción informativa. La versión francesa es la que prevalece.',
    kind: 'DOCUMENTO LEGAL',
    form: 'FORMULARIO PARA FIRMAR',
    dossier: 'EXPEDIENTE COMPLETO',
    docs: 'Documentos legales',
    clinic: 'Clínica veterinaria de Safi',
    version: 'Versión del',
    madeAt: ['En', ', a'],
    date: 'Fecha',
    sign: 'Firma del propietario, precedida de «leído y aprobado»:',
    owner: 'Firma del propietario',
    ownerNote: 'precedida de «leído y aprobado»',
    vet: 'Firma del veterinario',
    vetNote: 'y sello de la clínica'
  },
  docs: ({ v, name, address, email, phone, sentence }) => [
    [
      'Aviso legal',
      [
        [
          'Editor',
          [
            `Esta aplicación la edita ${name}, clínica veterinaria «VétoCare», Safí, Marruecos.`,
            [
              'Dirección: ' + address,
              'Teléfono: ' + phone,
              'Correo electrónico: ' + email,
              'Registro mercantil: ' + v('rc'),
              'Identificador común de la empresa (ICE): ' + v('ice'),
              'Identificador fiscal: ' + v('taxId'),
              'Inscripción en la Orden Nacional de Veterinarios: ' + v('order')
            ]
          ]
        ],
        ['Responsable de la publicación', sentence(v('director'))],
        ['Alojamiento', sentence(v('host'))],
        [
          'Propiedad intelectual',
          [
            'El nombre, el logotipo, los textos y la interfaz de VétoCare no pueden reproducirse sin autorización escrita de la clínica.'
          ]
        ]
      ]
    ],
    [
      'Condiciones de uso',
      [
        [
          '1. Objeto',
          [
            'Estas condiciones regulan el uso de la aplicación VétoCare: creación de una cuenta, consulta del historial de sus animales, citas, facturas, direcciones y mensajes de la clínica.'
          ]
        ],
        [
          '2. Acceso y cuenta',
          [
            'Se accede con una cuenta de Google. El registro está reservado a mayores de edad (18 años cumplidos). La clínica lo valida y puede rechazarlo si los datos son inexactos.',
            'Usted se compromete a facilitar datos exactos, mantenerlos actualizados y no compartir el acceso a su cuenta. Comunique sin demora cualquier uso no autorizado.'
          ]
        ],
        [
          '3. Uso permitido',
          [
            [
              'No acceder ni intentar acceder a datos de otros clientes.',
              'No perturbar el servicio ni eludir sus protecciones.',
              'No publicar contenido ilícito, injurioso o engañoso.'
            ]
          ]
        ],
        [
          '4. Información sanitaria',
          [
            'La información mostrada no sustituye un examen veterinario. La aplicación no es un servicio de urgencias: en caso de urgencia, llame a la clínica o acuda a un veterinario.'
          ]
        ],
        [
          '5. Disponibilidad y responsabilidad',
          [
            'La clínica procura mantener el servicio disponible, sin garantizar una disponibilidad continua. Su responsabilidad no puede excluirse cuando la ley lo prohíbe.'
          ]
        ],
        [
          '6. Suspensión y cierre',
          [
            'La clínica puede suspender una cuenta que incumpla estas condiciones. Puede pedir el cierre de su cuenta en cualquier momento.'
          ]
        ],
        [
          '7. Modificaciones',
          ['Si cambian estas condiciones, se le pedirá aceptarlas de nuevo en el siguiente inicio de sesión.']
        ],
        [
          '8. Ley aplicable',
          [
            'Se aplica el derecho marroquí. A falta de acuerdo amistoso, conocerán los tribunales marroquíes competentes, sin privar al consumidor de la protección de la Ley n.º 31-08.'
          ]
        ]
      ]
    ],
    [
      'Condiciones de los servicios',
      [
        [
          '1. Marco profesional',
          [
            'Los actos veterinarios los realizan veterinarios autorizados a ejercer conforme a la Ley n.º 21-80 e inscritos en la Orden Nacional de Veterinarios. El resto del equipo trabaja bajo su responsabilidad.'
          ]
        ],
        [
          '2. Citas',
          [
            'Las citas duran 30 minutos. Se envía una confirmación y puede enviarse un recordatorio la víspera. Si no puede acudir, avise a la clínica con al menos 24 horas de antelación.'
          ]
        ],
        [
          '3. Precios y pago',
          [
            'Los precios se expresan en dírhams. El importe facturado incluye la consulta y las vacunas o actos realizados. Puede pedirse un presupuesto antes de cualquier acto costoso. El pago se realiza al final de la visita, salvo acuerdo escrito.'
          ]
        ],
        [
          '4. Consentimiento para los cuidados',
          [
            'El propietario, o la persona autorizada por él, consiente los cuidados. Se exige autorización escrita antes de una anestesia, cirugía, hospitalización o eutanasia. En una urgencia vital, el veterinario puede prestar los primeros auxilios necesarios antes de localizar al propietario.'
          ]
        ],
        [
          '5. Obligaciones del veterinario',
          [
            'El veterinario presta cuidados conformes a los conocimientos actuales. Es una obligación de medios: no se puede garantizar la curación.'
          ]
        ],
        [
          '6. Obligaciones del propietario',
          [
            [
              'Informar de antecedentes, tratamientos en curso y alergias.',
              'Traer al animal atado o en un transportín.',
              'Avisar de cualquier riesgo de agresividad.',
              'Seguir las prescripciones y las citas de control.'
            ]
          ]
        ],
        [
          '7. Anulación y desistimiento',
          [
            'Una cita puede anularse sin coste antes de su fecha. Para un servicio contratado a distancia, la Ley n.º 31-08 prevé un plazo de desistimiento de siete días, con las excepciones legales, en particular para un servicio prestado a petición suya antes de que termine el plazo.'
          ]
        ],
        [
          '8. Reclamaciones',
          [
            `Dirija cualquier reclamación a la clínica (${email}, ${phone}) o mediante la página Contacto. Si no hay solución amistosa, puede acudir a las instancias competentes, entre ellas la Orden Nacional de Veterinarios para cuestiones deontológicas.`
          ]
        ]
      ]
    ],
    [
      'Política de privacidad',
      [
        [
          '1. Responsable del tratamiento',
          [
            `${[name, address].filter(Boolean).join(', ')}. Contacto para sus datos: ${email}.`,
            'Los tratamientos se rigen por la Ley n.º 09-08 sobre la protección de las personas físicas respecto al tratamiento de datos personales, controlada por la CNDP. Recibo de declaración: ' +
              v('cndp')
          ]
        ],
        [
          '2. Datos recogidos',
          [
            [
              'Cuenta de Google: nombre y correo electrónico.',
              'Registro: nombre, apellidos, país, ciudad, teléfono, dirección opcional, elección de WhatsApp y SMS.',
              'Seguimiento: animales, citas, consultas, diagnósticos, vacunas, facturas.',
              'Mensajes enviados desde la página Contacto.',
              'Su ubicación solo si usa «Cerca de mí»: permanece en su navegador.'
            ]
          ]
        ],
        [
          '3. Finalidades y base jurídica',
          [
            'Gestionar su cuenta y el cuidado de sus animales, confirmar y recordar citas, emitir facturas y responder a sus mensajes. Estos tratamientos se basan en su consentimiento, la prestación del servicio solicitado y las obligaciones legales de la clínica. Los mensajes de WhatsApp y SMS solo se envían si los ha aceptado.'
          ]
        ],
        [
          '4. Destinatarios y transferencias fuera de Marruecos',
          [
            'Solo el personal autorizado accede a los datos, según su función. Intervienen proveedores técnicos: Google (inicio de sesión), Resend (correos) y, si lo acepta, WhatsApp (mensajes enviados por la clínica). Los SMS salen del teléfono de la clínica. Estos proveedores pueden tratar datos fuera de Marruecos, en particular en Estados Unidos. Dichas transferencias están sujetas a los artículos 43 y 44 de la Ley n.º 09-08. Sus datos no se venden.'
          ]
        ],
        [
          '5. Plazos de conservación',
          [
            [
              'Cuenta: mientras esté activa y 1 año más.',
              'Historiales médicos de los animales: 5 años tras la última visita.',
              'Facturas y documentos contables: 10 años.',
              'Mensajes de contacto: 1 año.'
            ]
          ]
        ],
        [
          '6. Sus derechos',
          [
            `Tiene derecho de información, acceso, rectificación y oposición (Ley n.º 09-08, artículos 5 a 9) y puede retirar su consentimiento. Escriba a ${email} acreditando su identidad. También puede acudir a la CNDP (www.cndp.ma).`
          ]
        ],
        [
          '7. Cookies y almacenamiento local',
          [
            'La aplicación usa una cookie de sesión necesaria para el acceso (8 horas como máximo) y el almacenamiento local del navegador para las preferencias de visualización y la demostración. El botón de Google puede instalar sus propias cookies. La clínica no usa cookies publicitarias.'
          ]
        ],
        [
          '8. Seguridad',
          [
            'El acceso está limitado por función. Ningún sistema es infalible: comuníquenos cualquier incidente que observe.'
          ]
        ]
      ]
    ],
    [
      'Autorización de cuidados y anestesia',
      [
        [
          'Propietario',
          [
            'Nombre y apellidos: ____________________________',
            'Documento de identidad: ____________________  Teléfono: ____________________',
            'Dirección: __________________________________________'
          ]
        ],
        [
          'Animal',
          [
            'Nombre: ______________  Especie y raza: ______________',
            'Sexo: ______  Edad: ______  Peso: ______',
            'Alergias, enfermedades y tratamientos en curso: ______________________________'
          ]
        ],
        [
          'Acto previsto',
          ['Acto: ______________________________________________', 'Presupuesto estimado: ______________ DH']
        ],
        [
          'Declaración',
          [
            `Declaro ser el propietario del animal o estar autorizado por él. Autorizo a ${name} a realizar el acto indicado, con la anestesia necesaria. El veterinario me ha explicado el procedimiento, los beneficios esperados, los riesgos, incluida la muerte ligada a la anestesia, y las alternativas. He podido hacer preguntas. Autorizo las actuaciones urgentes necesarias en caso de complicación y me comprometo a abonar los gastos correspondientes.`
          ]
        ]
      ]
    ]
  ]
}
