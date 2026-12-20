/*==============================================================*/
/* Nom de SGBD :  MySQL 5.0                                     */
/* Date de cr�ation :  19/12/2026 20:36:47                      */
/*==============================================================*/


CREATE DATABASE IF NOT EXISTS TPSI;
USE TPSI;

/*==============================================================*/
/* Table : ADMINISTRER                                          */
/*==============================================================*/
create table ADMINISTRER
(
   CODE_VACCIN          varchar(10) not null,
   NUM_CONSULTATION     int not null,
   DATE_RAPPEL          date,
   PRIX_APPLIQUE        decimal(10,2),
   primary key (CODE_VACCIN, NUM_CONSULTATION)
)
ENGINE=InnoDB;

/*==============================================================*/
/* Table : ANIMAL                                               */
/*==============================================================*/
create table ANIMAL
(
   NUM_ANIMAL           int not null auto_increment,
   NUM_CLIENT           int not null,
   CODE_ESPECE          varchar(10) not null,
   NOM2                 varchar(50),
   SEXE                 char(1),
   DATE_NAISSANCE       date,
   POIDS                numeric(7,2),
   primary key (NUM_ANIMAL)
)
ENGINE=InnoDB;

/*==============================================================*/
/* Table : CONSULTATION                                         */
/*==============================================================*/
create table CONSULTATION
(
   NUM_CONSULTATION     int not null auto_increment,
   NUM_ANIMAL           int not null,
   CIN                  varchar(10) not null,
   NUM_RDV              int,
   DATE_CONSULTATION    date,
   DIAGNOSTIC           varchar(2000),
   PRIX                 numeric(10,2),
   primary key (NUM_CONSULTATION)
)
ENGINE=InnoDB;

/*==============================================================*/
/* Index : UK_CONSULTATION_RDV                                  */
/*==============================================================*/
create unique index UK_CONSULTATION_RDV on CONSULTATION
(
   NUM_RDV
);

/*==============================================================*/
/* Table : CRENEAU                                              */
/*==============================================================*/
create table CRENEAU
(
   NUM_CRENEAU          int not null auto_increment,
   CIN                  varchar(10) not null,
   DATE_CRENEAU         date not null,
   HEURE_DEBUT          time not null,
   primary key (NUM_CRENEAU)
)
ENGINE=InnoDB;

/*==============================================================*/
/* Index : UK_CRENEAU_VETERINAIRE                               */
/*==============================================================*/
create unique index UK_CRENEAU_VETERINAIRE on CRENEAU
(
   CIN,
   DATE_CRENEAU,
   HEURE_DEBUT
);

/*==============================================================*/
/* Table : ESPECE                                               */
/*==============================================================*/
create table ESPECE
(
   CODE_ESPECE          varchar(10) not null,
   LIBELLE              varchar(50),
   primary key (CODE_ESPECE)
)
ENGINE=InnoDB;

/*==============================================================*/
/* Table : PROPRIETAIRE                                         */
/*==============================================================*/
create table PROPRIETAIRE
(
   NUM_CLIENT           int not null auto_increment,
   NOM                  varchar(50),
   PRENOM               varchar(50),
   ADRESSE              varchar(150),
   TELEPHONE            varchar(20),
   EMAIL                varchar(254),
   MOT_DE_PASSE         varchar(255),
   primary key (NUM_CLIENT)
)
ENGINE=InnoDB;

/*==============================================================*/
/* Table : RENDEZ_VOUS                                          */
/*==============================================================*/
create table RENDEZ_VOUS
(
   NUM_RDV              int not null auto_increment,
   NUM_ANIMAL           int not null,
   NUM_CRENEAU          int not null,
   primary key (NUM_RDV)
)
ENGINE=InnoDB;

/*==============================================================*/
/* Index : UK_RENDEZ_VOUS_CRENEAU                               */
/*==============================================================*/
create unique index UK_RENDEZ_VOUS_CRENEAU on RENDEZ_VOUS
(
   NUM_CRENEAU
);

/*==============================================================*/
/* Table : VACCIN                                               */
/*==============================================================*/
create table VACCIN
(
   CODE_VACCIN          varchar(10) not null,
   NOM4                 varchar(50),
   PRIX2                numeric(10,2),
   primary key (CODE_VACCIN)
)
ENGINE=InnoDB;

/*==============================================================*/
/* Table : VETERINAIRE                                          */
/*==============================================================*/
create table VETERINAIRE
(
   CIN                  varchar(10) not null,
   NOM3                 varchar(50),
   PRENOM2              varchar(50),
   TELEPHONE2           varchar(20),
   SPECIALITE           varchar(100),
   primary key (CIN)
)
ENGINE=InnoDB;

alter table ADMINISTRER add constraint FK_ADMINISTRER foreign key (NUM_CONSULTATION)
      references CONSULTATION (NUM_CONSULTATION) on delete restrict on update restrict;

alter table ADMINISTRER add constraint FK_ADMINISTRER2 foreign key (CODE_VACCIN)
      references VACCIN (CODE_VACCIN) on delete restrict on update restrict;

alter table ANIMAL add constraint FK_APPARTENIR foreign key (CODE_ESPECE)
      references ESPECE (CODE_ESPECE) on delete restrict on update restrict;

alter table ANIMAL add constraint FK_POSSEDER foreign key (NUM_CLIENT)
      references PROPRIETAIRE (NUM_CLIENT) on delete restrict on update restrict;

alter table CONSULTATION add constraint FK_CONCERNER_CONSULTATION foreign key (NUM_ANIMAL)
      references ANIMAL (NUM_ANIMAL) on delete restrict on update restrict;

alter table CONSULTATION add constraint FK_REALISER foreign key (CIN)
      references VETERINAIRE (CIN) on delete restrict on update restrict;

alter table CONSULTATION add constraint FK_SUIVRE foreign key (NUM_RDV)
      references RENDEZ_VOUS (NUM_RDV) on delete restrict on update restrict;

alter table CRENEAU add constraint FK_DISPOSER foreign key (CIN)
      references VETERINAIRE (CIN) on delete restrict on update restrict;

alter table RENDEZ_VOUS add constraint FK_CONCERNER_RDV foreign key (NUM_ANIMAL)
      references ANIMAL (NUM_ANIMAL) on delete restrict on update restrict;

alter table RENDEZ_VOUS add constraint FK_RESERVER foreign key (NUM_CRENEAU)
      references CRENEAU (NUM_CRENEAU) on delete restrict on update restrict;

