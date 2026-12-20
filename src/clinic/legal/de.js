// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
export default {
  ui: {
    notice: 'Übersetzung zur Information. Verbindlich ist die französische Fassung.',
    kind: 'RECHTSDOKUMENT',
    form: 'FORMULAR ZUM UNTERSCHREIBEN',
    dossier: 'VOLLSTÄNDIGE UNTERLAGEN',
    docs: 'Rechtsdokumente',
    clinic: 'Tierarztpraxis Safi',
    version: 'Fassung vom',
    madeAt: ['Ort:', ', den'],
    date: 'Datum',
    sign: 'Unterschrift des Halters mit dem Vermerk „gelesen und genehmigt“:',
    owner: 'Unterschrift des Halters',
    ownerNote: 'mit Vermerk „gelesen und genehmigt“',
    vet: 'Unterschrift des Tierarztes',
    vetNote: 'und Praxisstempel'
  },
  docs: ({ v, name, address, email, phone, sentence }) => [
    [
      'Impressum',
      [
        [
          'Herausgeber',
          [
            `Diese Anwendung wird herausgegeben von ${name}, Tierarztpraxis „VétoCare“, Safi, Marokko.`,
            [
              'Anschrift: ' + address,
              'Telefon: ' + phone,
              'E-Mail: ' + email,
              'Handelsregister: ' + v('rc'),
              'Gemeinsame Unternehmenskennung (ICE): ' + v('ice'),
              'Steuernummer: ' + v('taxId'),
              'Eintragung bei der Nationalen Tierärztekammer: ' + v('order')
            ]
          ]
        ],
        ['Verantwortlich für den Inhalt', sentence(v('director'))],
        ['Hosting', sentence(v('host'))],
        [
          'Geistiges Eigentum',
          [
            'Name, Logo, Texte und Oberfläche von VétoCare dürfen ohne schriftliche Genehmigung der Praxis nicht vervielfältigt werden.'
          ]
        ]
      ]
    ],
    [
      'Nutzungsbedingungen',
      [
        [
          '1. Gegenstand',
          [
            'Diese Bedingungen regeln die Nutzung der Anwendung VétoCare: Kontoerstellung, Einsicht in die Akten Ihrer Tiere, Termine, Rechnungen, Adressen und Nachrichten der Praxis.'
          ]
        ],
        [
          '2. Zugang und Konto',
          [
            'Die Anmeldung erfolgt mit einem Google-Konto. Die Registrierung ist Volljährigen (ab 18 Jahren) vorbehalten. Die Praxis bestätigt sie und kann sie bei unrichtigen Angaben ablehnen.',
            'Sie verpflichten sich, richtige Angaben zu machen, sie aktuell zu halten und den Kontozugang nicht weiterzugeben. Melden Sie jede unbefugte Nutzung unverzüglich.'
          ]
        ],
        [
          '3. Erlaubte Nutzung',
          [
            [
              'Nicht auf Daten anderer Kunden zugreifen oder dies versuchen.',
              'Den Dienst nicht stören und seine Schutzmaßnahmen nicht umgehen.',
              'Keine rechtswidrigen, beleidigenden oder irreführenden Inhalte einstellen.'
            ]
          ]
        ],
        [
          '4. Gesundheitsinformationen',
          [
            'Die angezeigten Informationen ersetzen keine tierärztliche Untersuchung. Die Anwendung ist kein Notdienst: Rufen Sie im Notfall die Praxis an oder suchen Sie einen Tierarzt auf.'
          ]
        ],
        [
          '5. Verfügbarkeit und Haftung',
          [
            'Die Praxis bemüht sich um die Verfügbarkeit des Dienstes, garantiert sie aber nicht ununterbrochen. Die Haftung kann nicht ausgeschlossen werden, soweit das Gesetz dies verbietet.'
          ]
        ],
        [
          '6. Sperrung und Schließung',
          [
            'Die Praxis kann ein Konto bei Verstößen gegen diese Bedingungen sperren. Sie können jederzeit die Schließung Ihres Kontos verlangen.'
          ]
        ],
        [
          '7. Änderungen',
          ['Bei Änderungen dieser Bedingungen werden Sie bei der nächsten Anmeldung erneut um Zustimmung gebeten.']
        ],
        [
          '8. Anwendbares Recht',
          [
            'Es gilt marokkanisches Recht. Kommt keine gütliche Einigung zustande, sind die zuständigen marokkanischen Gerichte anzurufen; der Verbraucherschutz des Gesetzes Nr. 31-08 bleibt unberührt.'
          ]
        ]
      ]
    ],
    [
      'Leistungsbedingungen',
      [
        [
          '1. Berufsrechtlicher Rahmen',
          [
            'Tierärztliche Leistungen werden von Tierärzten erbracht, die nach dem Gesetz Nr. 21-80 zugelassen und bei der Nationalen Tierärztekammer eingetragen sind. Das übrige Team handelt unter ihrer Verantwortung.'
          ]
        ],
        [
          '2. Termine',
          [
            'Termine dauern 30 Minuten. Es wird eine Bestätigung und gegebenenfalls am Vortag eine Erinnerung gesendet. Bitte sagen Sie mindestens 24 Stunden vorher ab, wenn Sie verhindert sind.'
          ]
        ],
        [
          '3. Preise und Zahlung',
          [
            'Die Preise sind in Dirham angegeben. Der Rechnungsbetrag umfasst die Konsultation sowie durchgeführte Impfungen und Behandlungen. Vor kostspieligen Behandlungen kann ein Kostenvoranschlag verlangt werden. Die Zahlung ist am Ende des Besuchs fällig, sofern nichts anderes schriftlich vereinbart ist.'
          ]
        ],
        [
          '4. Einwilligung in die Behandlung',
          [
            'Der Halter oder eine von ihm beauftragte Person genehmigt die Behandlung. Vor Narkose, Operation, stationärer Aufnahme oder Euthanasie ist eine schriftliche Einwilligung erforderlich. Bei Lebensgefahr darf der Tierarzt die nötige Erstversorgung leisten, bevor er den Halter erreicht.'
          ]
        ],
        [
          '5. Pflichten des Tierarztes',
          [
            'Der Tierarzt behandelt nach dem aktuellen Stand des Wissens. Geschuldet wird die fachgerechte Bemühung; eine Heilung kann nicht garantiert werden.'
          ]
        ],
        [
          '6. Pflichten des Halters',
          [
            [
              'Vorerkrankungen, laufende Behandlungen und Allergien angeben.',
              'Das Tier angeleint oder in einer Transportbox bringen.',
              'Auf mögliche Aggressivität hinweisen.',
              'Verordnungen und Kontrolltermine einhalten.'
            ]
          ]
        ],
        [
          '7. Absage und Widerruf',
          [
            'Ein Termin kann vor seinem Datum kostenlos abgesagt werden. Bei im Fernabsatz vereinbarten Leistungen sieht das Gesetz Nr. 31-08 eine Widerrufsfrist von sieben Tagen vor, vorbehaltlich gesetzlicher Ausnahmen, insbesondere für Leistungen, die auf Ihren Wunsch vor Fristablauf erbracht wurden.'
          ]
        ],
        [
          '8. Beschwerden',
          [
            `Richten Sie Beschwerden an die Praxis (${email}, ${phone}) oder nutzen Sie die Kontaktseite. Ohne gütliche Lösung können Sie sich an die zuständigen Stellen wenden, bei berufsethischen Fragen an die Nationale Tierärztekammer.`
          ]
        ]
      ]
    ],
    [
      'Datenschutzerklärung',
      [
        [
          '1. Verantwortlicher',
          [
            `${[name, address].filter(Boolean).join(', ')}. Kontakt zu Ihren Daten: ${email}.`,
            'Die Verarbeitung unterliegt dem Gesetz Nr. 09-08 zum Schutz natürlicher Personen bei der Verarbeitung personenbezogener Daten unter Aufsicht der CNDP. Eingangsbestätigung der Meldung: ' +
              v('cndp')
          ]
        ],
        [
          '2. Erhobene Daten',
          [
            [
              'Google-Konto: Name und E-Mail-Adresse.',
              'Registrierung: Vorname, Name, Land, Stadt, Telefon, optionale Adresse, Wahl von WhatsApp und SMS.',
              'Behandlung: Tiere, Termine, Konsultationen, Diagnosen, Impfungen, Rechnungen.',
              'Über die Kontaktseite gesendete Nachrichten.',
              'Ihr Standort nur bei Nutzung von „In meiner Nähe“: Er bleibt in Ihrem Browser.'
            ]
          ]
        ],
        [
          '3. Zwecke und Rechtsgrundlagen',
          [
            'Verwaltung Ihres Kontos und der Versorgung Ihrer Tiere, Terminbestätigungen und -erinnerungen, Rechnungen und Beantwortung Ihrer Nachrichten. Grundlage sind Ihre Einwilligung, die Erbringung der gewünschten Leistung und gesetzliche Pflichten der Praxis. WhatsApp- und SMS-Nachrichten werden nur mit Ihrer Zustimmung gesendet.'
          ]
        ],
        [
          '4. Empfänger und Übermittlung ins Ausland',
          [
            'Nur befugtes Personal greift entsprechend seiner Rolle auf die Daten zu. Beteiligte Dienstleister: Google (Anmeldung), Resend (E-Mail) und, wenn Sie zustimmen, WhatsApp (Nachrichten der Praxis). SMS werden vom Telefon der Praxis gesendet. Diese Dienstleister können Daten außerhalb Marokkos verarbeiten, insbesondere in den USA. Solche Übermittlungen unterliegen den Artikeln 43 und 44 des Gesetzes Nr. 09-08. Ihre Daten werden nicht verkauft.'
          ]
        ],
        [
          '5. Speicherdauer',
          [
            [
              'Konto: solange aktiv, danach 1 Jahr.',
              'Krankenakten der Tiere: 5 Jahre nach dem letzten Besuch.',
              'Rechnungen und Buchungsbelege: 10 Jahre.',
              'Kontaktnachrichten: 1 Jahr.'
            ]
          ]
        ],
        [
          '6. Ihre Rechte',
          [
            `Sie haben ein Recht auf Information, Auskunft, Berichtigung und Widerspruch (Gesetz Nr. 09-08, Artikel 5 bis 9) und können Ihre Einwilligung widerrufen. Schreiben Sie mit Identitätsnachweis an ${email}. Sie können sich auch an die CNDP wenden (www.cndp.ma).`
          ]
        ],
        [
          '7. Cookies und lokaler Speicher',
          [
            'Die Anwendung verwendet ein für die Anmeldung notwendiges Sitzungscookie (höchstens 8 Stunden) und den lokalen Speicher des Browsers für Anzeigeeinstellungen und die Demonstration. Die Google-Schaltfläche kann eigene Cookies setzen. Die Praxis verwendet keine Werbecookies.'
          ]
        ],
        [
          '8. Sicherheit',
          ['Der Zugriff ist nach Rollen beschränkt. Kein System ist unfehlbar; melden Sie uns daher jeden Vorfall.']
        ]
      ]
    ],
    [
      'Einwilligung in Behandlung und Narkose',
      [
        [
          'Halter',
          [
            'Vor- und Nachname: ____________________________',
            'Ausweisnummer: ____________________  Telefon: ____________________',
            'Anschrift: __________________________________________'
          ]
        ],
        [
          'Tier',
          [
            'Name: ______________  Art und Rasse: ______________',
            'Geschlecht: ______  Alter: ______  Gewicht: ______',
            'Allergien, Krankheiten und laufende Behandlungen: ______________________________'
          ]
        ],
        [
          'Geplanter Eingriff',
          ['Eingriff: ______________________________________________', 'Geschätzte Kosten: ______________ DH']
        ],
        [
          'Erklärung',
          [
            `Ich erkläre, der Halter des Tieres oder von ihm beauftragt zu sein. Ich ermächtige ${name}, den angegebenen Eingriff mit der erforderlichen Narkose durchzuführen. Der Tierarzt hat mir den Ablauf, den erwarteten Nutzen, die Risiken einschließlich des narkosebedingten Todes und die Alternativen erklärt. Ich konnte Fragen stellen. Ich genehmige die bei Komplikationen nötigen dringenden Maßnahmen und verpflichte mich, die entsprechenden Kosten zu zahlen.`
          ]
        ]
      ]
    ]
  ]
}
