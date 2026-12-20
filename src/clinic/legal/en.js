// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
export default {
  ui: {
    notice: 'Translation for your convenience. The French version is the binding one.',
    kind: 'LEGAL DOCUMENT',
    form: 'FORM TO SIGN',
    dossier: 'COMPLETE FILE',
    docs: 'Legal documents',
    clinic: 'Veterinary practice, Safi',
    version: 'Version of',
    madeAt: ['Signed at', ', on'],
    date: 'Date',
    sign: 'Owner’s signature, preceded by “read and approved”:',
    owner: 'Owner’s signature',
    ownerNote: 'preceded by “read and approved”',
    vet: 'Veterinarian’s signature',
    vetNote: 'and practice stamp'
  },
  docs: ({ v, name, address, email, phone, sentence }) => [
    [
      'Legal notice',
      [
        [
          'Publisher',
          [
            `This application is published by ${name}, “VétoCare” veterinary practice, Safi, Morocco.`,
            [
              'Address: ' + address,
              'Telephone: ' + phone,
              'E-mail: ' + email,
              'Trade register: ' + v('rc'),
              'Common company identifier (ICE): ' + v('ice'),
              'Tax identifier: ' + v('taxId'),
              'National Order of Veterinarians registration: ' + v('order')
            ]
          ]
        ],
        ['Publication manager', sentence(v('director'))],
        ['Hosting', sentence(v('host'))],
        [
          'Intellectual property',
          [
            'The VétoCare name, logo, texts and interface may not be reproduced without the practice’s written permission.'
          ]
        ]
      ]
    ],
    [
      'Terms of use',
      [
        [
          '1. Purpose',
          [
            'These terms govern the use of the VétoCare application: creating an account, viewing your animals’ records, appointments, invoices, addresses and messages from the practice.'
          ]
        ],
        [
          '2. Access and account',
          [
            'You sign in with a Google account. Registration is reserved for adults (aged 18 or over). The practice approves it and may refuse it if the information is inaccurate.',
            'You agree to provide accurate information, keep it up to date and not share access to your account. Report any unauthorised use without delay.'
          ]
        ],
        [
          '3. Permitted use',
          [
            [
              'Do not access or attempt to access other clients’ data.',
              'Do not disrupt the service or bypass its protections.',
              'Do not post unlawful, abusive or misleading content.'
            ]
          ]
        ],
        [
          '4. Health information',
          [
            'The information shown does not replace a veterinary examination. The application is not an emergency service: in an emergency, telephone the practice or go to a veterinarian.'
          ]
        ],
        [
          '5. Availability and liability',
          [
            'The practice endeavours to keep the service available but does not guarantee continuous availability. Its liability cannot be excluded where the law forbids it.'
          ]
        ],
        [
          '6. Suspension and closure',
          [
            'The practice may suspend an account that breaches these terms. You may ask to close your account at any time.'
          ]
        ],
        ['7. Changes', ['If these terms change, you will be asked to accept them again at your next sign-in.']],
        [
          '8. Governing law',
          [
            'Moroccan law applies. Failing an amicable agreement, the competent Moroccan courts have jurisdiction, without depriving consumers of the protections of Law No. 31-08.'
          ]
        ]
      ]
    ],
    [
      'Terms of service',
      [
        [
          '1. Professional framework',
          [
            'Veterinary acts are performed by veterinarians authorised to practise under Law No. 21-80 and registered with the National Order of Veterinarians. The rest of the team works under their responsibility.'
          ]
        ],
        [
          '2. Appointments',
          [
            'Appointments last 30 minutes. A confirmation is sent and a reminder may be sent the day before. Please warn the practice at least 24 hours ahead if you cannot attend.'
          ]
        ],
        [
          '3. Prices and payment',
          [
            'Prices are in dirhams. The invoiced amount covers the consultation and the vaccines or acts performed. An estimate may be requested before any costly act. Payment is due at the end of the visit unless agreed otherwise in writing.'
          ]
        ],
        [
          '4. Consent to care',
          [
            'The owner, or a person they have appointed, authorises the care. Written authorisation is required before anaesthesia, surgery, hospitalisation or euthanasia. In a life-threatening emergency, the veterinarian may give the necessary first aid before reaching the owner.'
          ]
        ],
        [
          '5. Veterinarian’s obligations',
          [
            'The veterinarian provides care consistent with current knowledge. This is an obligation of means: recovery cannot be guaranteed.'
          ]
        ],
        [
          '6. Owner’s obligations',
          [
            [
              'Report medical history, current treatments and allergies.',
              'Bring the animal on a lead or in a carrier.',
              'Warn of any risk of aggression.',
              'Follow prescriptions and follow-up appointments.'
            ]
          ]
        ],
        [
          '7. Cancellation and withdrawal',
          [
            'An appointment may be cancelled free of charge before its date. For a service agreed at a distance, Law No. 31-08 provides a seven-day withdrawal period, subject to legal exceptions, in particular for a service performed at your request before that period ends.'
          ]
        ],
        [
          '8. Complaints',
          [
            `Send any complaint to the practice (${email}, ${phone}) or through the Contact page. If no amicable solution is found, you may refer the matter to the competent bodies, including the National Order of Veterinarians for questions of professional conduct.`
          ]
        ]
      ]
    ],
    [
      'Privacy policy',
      [
        [
          '1. Data controller',
          [
            `${[name, address].filter(Boolean).join(', ')}. Contact for your data: ${email}.`,
            'Processing is governed by Law No. 09-08 on the protection of individuals with regard to the processing of personal data, overseen by the CNDP. Declaration receipt: ' +
              v('cndp')
          ]
        ],
        [
          '2. Data collected',
          [
            [
              'Google account: name and e-mail address.',
              'Registration: first name, surname, country, city, telephone, optional address, WhatsApp and SMS choices.',
              'Care records: animals, appointments, consultations, diagnoses, vaccines, invoices.',
              'Messages sent through the Contact page.',
              'Your location only if you use “Around me”: it stays in your browser.'
            ]
          ]
        ],
        [
          '3. Purposes and legal basis',
          [
            'Managing your account and your animals’ care, confirming and reminding you of appointments, issuing invoices and answering your messages. This processing relies on your consent, the performance of the service requested and the practice’s legal obligations. WhatsApp and SMS messages are sent only if you accepted them.'
          ]
        ],
        [
          '4. Recipients and transfers outside Morocco',
          [
            'Only authorised staff access the data, according to their role. Technical providers are involved: Google (sign-in), Resend (e-mail) and, if you accept it, WhatsApp (messages sent by the practice). SMS messages are sent from the practice’s telephone. These providers may process data outside Morocco, notably in the United States. Such transfers are subject to Articles 43 and 44 of Law No. 09-08. Your data is not sold.'
          ]
        ],
        [
          '5. Retention periods',
          [
            [
              'Account: while active, then 1 year.',
              'Animal medical records: 5 years after the last visit.',
              'Invoices and accounting documents: 10 years.',
              'Contact messages: 1 year.'
            ]
          ]
        ],
        [
          '6. Your rights',
          [
            `You have the right to information, access, rectification and objection (Law No. 09-08, Articles 5 to 9), and you may withdraw your consent. Write to ${email} with proof of identity. You may also contact the CNDP (www.cndp.ma).`
          ]
        ],
        [
          '7. Cookies and local storage',
          [
            'The application uses a session cookie required for sign-in (8 hours at most) and the browser’s local storage for display preferences and the demonstration. The Google sign-in button may set its own cookies. The practice uses no advertising cookies.'
          ]
        ],
        [
          '8. Security',
          ['Access is restricted by role. No system is infallible, so please report any incident you notice.']
        ]
      ]
    ],
    [
      'Consent to treatment and anaesthesia',
      [
        [
          'Owner',
          [
            'Full name: ____________________________',
            'National ID card: ____________________  Telephone: ____________________',
            'Address: __________________________________________'
          ]
        ],
        [
          'Animal',
          [
            'Name: ______________  Species and breed: ______________',
            'Sex: ______  Age: ______  Weight: ______',
            'Allergies, illnesses and current treatments: ______________________________'
          ]
        ],
        [
          'Planned procedure',
          ['Procedure: ______________________________________________', 'Estimated cost: ______________ DH']
        ],
        [
          'Declaration',
          [
            `I declare that I am the animal’s owner or have been appointed by the owner. I authorise ${name} to carry out the procedure stated, with the necessary anaesthesia. The veterinarian has explained the procedure, the expected benefits, the risks, including death linked to anaesthesia, and the alternatives. I have been able to ask my questions. I authorise any urgent actions needed in case of complications, and I undertake to pay the corresponding fees.`
          ]
        ]
      ]
    ]
  ]
}
