import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { logInfo, logWarn } from "../../logger.js";
import { MIGRATION_ROOT } from "../../migration/paths.js";
import { runSqlFile } from "../../migration/runSql.js";
import { loadCsvToTable } from "../loaders/loadCsv.js";
import type { SeedConfig, SeedDb } from "../types.js";
import { tableExists } from "../utils/db.js";

async function normalizeCsvFile(sourceFilePath: string): Promise<void> {
  const raw = await readFile(sourceFilePath, "utf8");
  const lines = raw.split(/\r?\n/);

  while (lines.length > 0 && lines[lines.length - 1]?.trim() === "") {
    lines.pop();
  }

  const normalized = `${lines.join("\n")}\n`;
  if (normalized !== raw) {
    await writeFile(sourceFilePath, normalized, "utf8");
  }
}

export async function seedSubjects(db: SeedDb, config: SeedConfig): Promise<void> {
  logInfo("seedSubjects: start");

  const hasSubject = await tableExists(db, "sub_subject");

  if (!hasSubject) {
    logWarn("seedSubjects: skipped (sub_subject not found).");
    return;
  }

  await db.query("TRUNCATE TABLE sub_subject_link;");
  await db.query("TRUNCATE TABLE sub_subject;");
  await db.query("TRUNCATE TABLE sub_level_title;");
  await db.query("TRUNCATE TABLE sub_level_item;");
  await db.query("TRUNCATE TABLE sub_category;");

  //
  // Load the subjects
  //
  let sourceFilePath = path.join(config.dataRoot, "subjects", "sub_subject.csv");
  const copyFile = config.target === "local" && config.uploadMode === "local_copy";
  await normalizeCsvFile(sourceFilePath);

  await loadCsvToTable(db, config, {
    sourceFilePath,
    uploadTargetPath: "subjects/sub_subject.csv",
    tableName: "sub_subject",
    replace: false,
    fieldsTerminatedBy: ",",
    enclosedBy: "\"",
    linesTerminatedBy: "\n",
    charset: "utf8mb4",
    copyFile,
    strictExistsOnly: !copyFile,
    ignoreLines: 1,
    columns: ["subjectId", "subject"]
  });

  //
  // Load the subjects category's
  //
  sourceFilePath = path.join(config.dataRoot, "subjects", "sub_category.csv");
  await normalizeCsvFile(sourceFilePath);

  await loadCsvToTable(db, config, {
    sourceFilePath,
    uploadTargetPath: "subjects/sub_category.csv",
    tableName: "sub_category",
    replace: false,
    fieldsTerminatedBy: ",",
    enclosedBy: "\"",
    linesTerminatedBy: "\n",
    charset: "utf8mb4",
    copyFile,
    strictExistsOnly: !copyFile,
    ignoreLines: 1,
    columns: ["categoryId", "category", "area", "subArea"],
    nullIfEmptyColumns: ["subArea"]
  });

  //
  // Load the subjects level titles
  //
  sourceFilePath = path.join(config.dataRoot, "subjects", "sub_level_title.csv");
  await normalizeCsvFile(sourceFilePath);

  await loadCsvToTable(db, config, {
    sourceFilePath,
    uploadTargetPath: "subjects/sub_level_title.csv",
    tableName: "sub_level_title",
    replace: false,
    fieldsTerminatedBy: ",",
    enclosedBy: "\"",
    linesTerminatedBy: "\n",
    charset: "utf8mb4",
    copyFile,
    strictExistsOnly: !copyFile,
    ignoreLines: 1,
    columns: ["levelId", "levelLabel", "levelTitle"]
  });

  //
  // Load the subjects level titles
  //
  sourceFilePath = path.join(config.dataRoot, "subjects", "sub_level_item.csv");
  await normalizeCsvFile(sourceFilePath);

  await loadCsvToTable(db, config, {
    sourceFilePath,
    uploadTargetPath: "subjects/sub_level_item.csv",
    tableName: "sub_level_item",
    replace: false,
    fieldsTerminatedBy: ",",
    enclosedBy: "\"",
    linesTerminatedBy: "\n",
    charset: "utf8mb4",
    copyFile,
    strictExistsOnly: !copyFile,
    ignoreLines: 1,
    columns: [ "levelId", "levelItem", "orderAsc"]
  });

  // Ensure we always use the latest procedure definition before generating subject links.
  await db.query("DROP PROCEDURE IF EXISTS `spAddSubCategoryLink`;");
  const subjectLinkProcedureInstallPath = path.join(
    MIGRATION_ROOT,
    "procedures",
    "sp-add-sub-category-link",
    "00001-create-procedure",
    "install.sql"
  );
  await runSqlFile(subjectLinkProcedureInstallPath);

  // Subject_link stored procedures
   await db.query (`CALL spAddSubCategoryLink ( "AAT",                                  "Professional",                              "Accountancy",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "ACA(ICAEW)",                                  "Professional",                              "Accountancy",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "ACCA",                                  "Professional",                              "Accountancy",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Access",                                  "IT",                              "Databases",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Access",                                  "IT",                              "Software Packages",                        "Microsoft", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Accounting",                                  "Academic",                              "Applied Sciences",                        "Business", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Adobe Illustrator",                                  "IT",                              "Graphics",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Adobe Indesign",                                  "IT",                              "Graphics",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Adobe Photoshop",                                  "IT",                              "Graphics",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Affinity Designer",                                  "IT",                              "Graphics",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Afrikaans",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "After Effects",                                  "IT",                              "Software Packages",                        "Adobe", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Agriculture",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Aikido",                                  "Lifestyle",                              "Self Defense",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Aircraft Studies",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Albanian",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Amazon DynamoDB",                                  "IT",                              "Databases",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Amazon Redshift",                                  "IT",                              "Databases",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Ancient History",                                  "Academic",                              "Humanities",                        "History", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Animal Management",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Animate",                                  "IT",                              "Software Packages",                        "Adobe", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Apple iOS",                                  "IT",                              "Operating Systems",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Apple MacOS",                                  "IT",                              "Operating Systems",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Arabic",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Arabic",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Archery",                                  "Lifestyle",                              "Sport",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Art and Design",                                  "Academic",                              "Humanities",                        "Visual Arts", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Asian Cooking",                                  "Lifestyle",                              "Food and Drink",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Astronomy",                                  "Academic",                              "Natural Sciences",                        "Space Sciences", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "ATT",                                  "Professional",                              "Accountancy",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Automotive",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "AWS",                                  "IT",                              "Cloud Providers",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Azure",                                  "IT",                              "Cloud Providers",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Bahasa Indonesia",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Baking",                                  "Lifestyle",                              "Food and Drink",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Ballet",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Ballroom Dance",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Bangladesh Studies",                                  "Academic",                              "Social Sciences",                        "Sociology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Baritone",                                  "Academic",                              "Musical Instrument",                        "Bass", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Baritone",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Bass Trombone",                                  "Academic",                              "Musical Instrument",                        "Bass", "MUSICAL_GRADE_6_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Bass Trombone",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Bassoon",                                  "Academic",                              "Musical Instrument",                        "Woodwind", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Bassoon",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Beer Brewing",                                  "Lifestyle",                              "Food and Drink",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Belly Dancing",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Bengali",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Bengali",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Biology",                                  "Academic",                              "Natural Sciences",                        "Biology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Bollywood Dancing",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Bookkeeping",                                  "Professional",                              "Accountancy",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Boxing",                                  "Lifestyle",                              "Self Defense",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Breakdancing",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Bulgarian",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Business",                                  "Academic",                              "Applied Sciences",                        "Business", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Business Communications",                                  "Academic",                              "Applied Sciences",                        "Business", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Business Management",                                  "Academic",                              "Applied Sciences",                        "Business", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Business Services",                                  "Academic",                              "Applied Sciences",                        "Business", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "C#",                                  "IT",                              "Programming Languages",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "C#",                                  "IT",                              "Software Packages",                        "Microsoft", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "C++",                                  "IT",                              "Programming Languages",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Cake decorating",                                  "Academic",                              "Social Sciences",                        "Sociology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Cake decorating",                                  "Lifestyle",                              "Food and Drink",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Calligraphy",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Candle Making",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Cantonese",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Capoeira",                                  "Lifestyle",                              "Self Defense",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Captivate",                                  "IT",                              "Software Packages",                        "Adobe", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Care",                                  "Academic",                              "Applied Sciences",                        "Medicine and Health", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Cassandra",                                  "IT",                              "Databases",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Cello",                                  "Academic",                              "Musical Instrument",                        "Bowed Strings", "MUSICAL_GRADE_INIT_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Cello",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Ceramics - Pottery",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Ceramics - Scultures",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Ceramics - Tiles",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Ceroc",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Chemistry",                                  "Academic",                              "Natural Sciences",                        "Chemistry", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Child Care",                                  "Academic",                              "Social Sciences",                        "Psychology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Child Development",                                  "Academic",                              "Social Sciences",                        "Psychology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Chinese",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Chinese",                                  "Lifestyle",                              "Food and Drink",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Chocolate",                                  "Lifestyle",                              "Food and Drink",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "CIMA",                                  "Professional",                              "Accountancy",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "CIOT",                                  "Professional",                              "Accountancy",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Citizenship Studies",                                  "Academic",                              "Social Sciences",                        "Sociology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Clarinet",                                  "Academic",                              "Musical Instrument",                        "Woodwind", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Clarinet",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Classical Civilisation",                                  "Academic",                              "Humanities",                        "History", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Climbing",                                  "Lifestyle",                              "Sport",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Comic Art",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Commerce",                                  "Academic",                              "Applied Sciences",                        "Business", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Computer Science",                                  "Academic",                              "Formal Sciences",                        "Computer Science", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Computing",                                  "Academic",                              "Formal Sciences",                        "Computer Science", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Construction",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Contemporary Dance",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Cooking basics",                                  "Lifestyle",                              "Food and Drink",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "CorelDraw Graphics Suite",                                  "IT",                              "Graphics",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Cornet",                                  "Academic",                              "Musical Instrument",                        "Bass", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Cornet",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Countryside management",                                  "Academic",                              "Social Sciences",                        "Sociology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Craft",                                  "Academic",                              "Humanities",                        "Visual Arts", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Croatian",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "CSS",                                  "IT",                              "Programming Languages",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "CTA",                                  "Professional",                              "Accountancy",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Czech",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Czech",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Dance",                                  "Academic",                              "Humanities",                        "Performing Arts", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Danish",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "DB2",                                  "IT",                              "Databases",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Dental",                                  "Academic",                              "Applied Sciences",                        "Medicine and Health", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Descant Recorder",                                  "Academic",                              "Musical Instrument",                        "Woodwind", "MUSICAL_GRADE_1_5" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Descant Recorder",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Design",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Design & Technology",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Design and Communication",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Design and Technology",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Digital Art",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Digital Technology",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Double Bass",                                  "Academic",                              "Musical Instrument",                        "Bowed Strings", "MUSICAL_GRADE_INIT_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Double Bass",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Drama",                                  "Academic",                              "Humanities",                        "Performing Arts", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Drawing - Chalk",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Drawing - Charcoal",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Drawing - Crayon",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Drawing - Pastel",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Drawing - Pen / Ink",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Drawing - Pencil",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Dreamweaver",                                  "IT",                              "Software Packages",                        "Adobe", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Dutch",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Dutch",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "E Flat Horm",                                  "Academic",                              "Musical Instrument",                        "Bass", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Economics",                                  "Academic",                              "Social Sciences",                        "Economics", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Electronics",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Engineering",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "English",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "English Language",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "English Literature",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Environment Management",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Environmental Management",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Environmental Science",                                  "Academic",                              "Natural Sciences",                        "Earth Sciences", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Environmental Technology",                                  "Academic",                              "Natural Sciences",                        "Earth Sciences", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Equine Management",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Esports",                                  "Academic",                              "Applied Sciences",                        "Medicine and Health", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Euphonium",                                  "Academic",                              "Musical Instrument",                        "Bass", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Euphonium",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Excel",                                  "IT",                              "Software Packages",                        "Microsoft", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Fashion",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Fashion and Textiles",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Fencing",                                  "Lifestyle",                              "Sport",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Film and Animation",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Film Studies",                                  "Academic",                              "Humanities",                        "Performing Arts", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Finance",                                  "Academic",                              "Applied Sciences",                        "Business", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Fine Art",                                  "Academic",                              "Humanities",                        "Visual Arts", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Finnish",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Flamenco",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Floristry",                                  "Academic",                              "Humanities",                        "Visual Arts", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Flugelhorn",                                  "Academic",                              "Musical Instrument",                        "Bass", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Flugelhorn",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Flute",                                  "Academic",                              "Musical Instrument",                        "Woodwind", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Flute",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Food Nutrition",                                  "Academic",                              "Applied Sciences",                        "Medicine and Health", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Football",                                  "Lifestyle",                              "Sport",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Forensic Criminal",                                  "Academic",                              "Humanities",                        "Law", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Forestry",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Foxtrot",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "French",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "French",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Further Maths",                                  "Academic",                              "Formal Sciences",                        "Mathematics", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Gaeilge",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Gaelic",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Gaelic",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Gàidhlig",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Geography",                                  "Academic",                              "Natural Sciences",                        "Earth Sciences", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Geology",                                  "Academic",                              "Natural Sciences",                        "Earth Sciences", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "German",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "GIMP",                                  "IT",                              "Graphics",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Glass - Stained Glass",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Gluten Free",                                  "Lifestyle",                              "Food and Drink",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Go",                                  "IT",                              "Programming Languages",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Golf",                                  "Lifestyle",                              "Sport",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Google Android",                                  "IT",                              "Operating Systems",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Google Cloud",                                  "IT",                              "Cloud Providers",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Graphic Design",                                  "Academic",                              "Humanities",                        "Visual Arts", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Gravit Designer",                                  "IT",                              "Graphics",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Greek",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Greek",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Guitar",                                  "Academic",                              "Musical Instrument",                        "Other Instruments", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Guitar",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Gujarati",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Gujarati",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Hair and Beauty",                                  "Academic",                              "Applied Sciences",                        "Medicine and Health", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Harp (Non-pedal)",                                  "Academic",                              "Musical Instrument",                        "Harps", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Harp (Non-pedal)",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Harp (Pedal)",                                  "Academic",                              "Musical Instrument",                        "Harps", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Harp (Pedal)",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Harpsichord",                                  "Academic",                              "Musical Instrument",                        "Other Instruments", "MUSICAL_GRADE_4_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Harpsichord",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Health and Social Care",                                  "Academic",                              "Applied Sciences",                        "Medicine and Health", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Healthcare",                                  "Academic",                              "Applied Sciences",                        "Medicine and Health", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Hebrew",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Hindi",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Hindi",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Hinduism",                                  "Academic",                              "Humanities",                        "Theology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Hip Hop Dance",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "History",                                  "Academic",                              "Humanities",                        "History", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "History of Art",                                  "Academic",                              "Humanities",                        "Visual Arts", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Home Economics",                                  "Academic",                              "Social Sciences",                        "Sociology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Horn",                                  "Academic",                              "Musical Instrument",                        "Bass", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Horn",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Horse Riding",                                  "Lifestyle",                              "Sport",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Horticultural",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Hospitality",                                  "Academic",                              "Social Sciences",                        "Economics", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "HTML",                                  "IT",                              "Programming Languages",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Hungarian",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "IBM",                                  "IT",                              "Cloud Providers",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "ICAS",                                  "Professional",                              "Accountancy",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "ICT",                                  "Academic",                              "Formal Sciences",                        "Computer Science", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Illustrator",                                  "IT",                              "Software Packages",                        "Adobe", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "InDesign",                                  "IT",                              "Software Packages",                        "Adobe", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Indian",                                  "Lifestyle",                              "Food and Drink",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Indonesian",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Indonesian",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Information Technology",                                  "Academic",                              "Formal Sciences",                        "Computer Science", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Inkscape",                                  "IT",                              "Graphics",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Instrumental / Vocal Teaching",                                  "Academic",                              "Musical Instrument",                        "Advanced - General", "MUSICAL_DIP" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Instrumental / Vocal Teaching",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Irish",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "isiZulu",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Islamic Studies",                                  "Academic",                              "Humanities",                        "Theology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Italian",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Italian",                                  "Lifestyle",                              "Food and Drink",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Italian",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Japanese",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Japanese",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Java",                                  "IT",                              "Programming Languages",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Javascript",                                  "IT",                              "Programming Languages",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Jazz",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Jazz Clarinet",                                  "Academic",                              "Musical Instrument",                        "Advanced - Jazz", "MUSICAL_GRADE_1_5" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Jazz Cornet",                                  "Academic",                              "Musical Instrument",                        "Advanced - Jazz", "MUSICAL_GRADE_1_5" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Jazz Flugelhorn",                                  "Academic",                              "Musical Instrument",                        "Advanced - Jazz", "MUSICAL_GRADE_1_5" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Jazz Flute",                                  "Academic",                              "Musical Instrument",                        "Advanced - Jazz", "MUSICAL_GRADE_1_5" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Jazz Piano",                                  "Academic",                              "Musical Instrument",                        "Advanced - Jazz", "MUSICAL_GRADE_1_5" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Jazz Saxophone",                                  "Academic",                              "Musical Instrument",                        "Advanced - Jazz", "MUSICAL_GRADE_1_5" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Jazz Trombone",                                  "Academic",                              "Musical Instrument",                        "Advanced - Jazz", "MUSICAL_GRADE_1_5" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Jazz Trumpet",                                  "Academic",                              "Musical Instrument",                        "Advanced - Jazz", "MUSICAL_GRADE_1_5" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Jewelry",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Jive",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Journalism",                                  "Academic",                              "Social Sciences",                        "Economics", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Ju-jutsu",                                  "Lifestyle",                              "Self Defense",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Judo",                                  "Lifestyle",                              "Self Defense",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Karate",                                  "Lifestyle",                              "Self Defense",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Keyboard",                                  "Academic",                              "Musical Instrument",                        "Other Instruments", "MUSICAL_METAL_SCALE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Keyboard",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Kickboxing",                                  "Lifestyle",                              "Self Defense",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Korean",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Korean",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Krav-Maga",                                  "Lifestyle",                              "Self Defense",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Krump",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Kung Fu",                                  "Lifestyle",                              "Self Defense",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Latin",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Latin",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Law",                                  "Academic",                              "Humanities",                        "Law", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Leisure",                                  "Academic",                              "Applied Sciences",                        "Medicine and Health", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Leisure and Tourism",                                  "Academic",                              "Applied Sciences",                        "Medicine and Health", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Leisure Studies",                                  "Academic",                              "Applied Sciences",                        "Medicine and Health", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "LeRoc",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Lifestyle",                                  "Academic",                              "Social Sciences",                        "Economics", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Lightroom",                                  "IT",                              "Software Packages",                        "Adobe", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Line Dancing",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Linux",                                  "IT",                              "Operating Systems",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Literature",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Malay",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Malay",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Mandarin",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Mandarin",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Manufacture",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Maria",                                  "IT",                              "Databases",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Marine Science",                                  "Academic",                              "Natural Sciences",                        "Biology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Marketing",                                  "Academic",                              "Applied Sciences",                        "Business", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Materials",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Maths",                                  "Academic",                              "Formal Sciences",                        "Mathematics", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Maths Applied",                                  "Academic",                              "Formal Sciences",                        "Mathematics", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Maths of Mechanics",                                  "Academic",                              "Formal Sciences",                        "Mathematics", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Maths Pure",                                  "Academic",                              "Formal Sciences",                        "Mathematics", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Matlab",                                  "IT",                              "Programming Languages",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Media",                                  "Academic",                              "Social Sciences",                        "Economics", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Metalwork",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Microsoft Windows",                                  "IT",                              "Operating Systems",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Mixed Media",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "MongoDB",                                  "IT",                              "Databases",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Motor Vehicles",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Moving Image Art",                                  "Academic",                              "Formal Sciences",                        "Computer Science", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Music",                                  "Academic",                              "Humanities",                        "Performing Arts", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Music Direction",                                  "Academic",                              "Musical Instrument",                        "Advanced - General", "MUSICAL_DIP" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Music Performance",                                  "Academic",                              "Musical Instrument",                        "Advanced - General", "MUSICAL_DIP" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Music Theory",                                  "Academic",                              "Musical Instrument",                        "General", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Music Theory",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Musical Theatre",                                  "Academic",                              "Musical Instrument",                        "Other Instruments", "MUSICAL_GRADE_1_3" );`)
   await db.query (`CALL spAddSubCategoryLink ( "MySQL",                                  "IT",                              "Databases",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Nepal Studies",                                  "Academic",                              "Social Sciences",                        "Sociology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Nepali",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Norwegian",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Nutrition",                                  "Lifestyle",                              "Food and Drink",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Oboe",                                  "Academic",                              "Musical Instrument",                        "Woodwind", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Oboe",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Office",                                  "IT",                              "Software Packages",                        "Microsoft", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Oracle",                                  "IT",                              "Databases",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Organ",                                  "Academic",                              "Musical Instrument",                        "Other Instruments", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Organ",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Outlook",                                  "IT",                              "Software Packages",                        "Microsoft", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Paint Acrylic",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Paint Oil",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Paint Watercolour",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Pakistan Studies",                                  "Academic",                              "Social Sciences",                        "Sociology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Panjabi",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Pecussion (Combined)",                                  "Academic",                              "Musical Instrument",                        "Percussion", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Performance-only",                                  "Academic",                              "Musical Instrument",                        "Advanced - General", "MUSICAL_ARSM" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Performing Arts",                                  "Academic",                              "Humanities",                        "Performing Arts", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Perl",                                  "IT",                              "Programming Languages",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Persian",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Personal Training",                                  "Lifestyle",                              "Sport",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Pharmaceutical Science",                                  "Academic",                              "Applied Sciences",                        "Medicine and Health", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Philosophy",                                  "Academic",                              "Humanities",                        "Philosophy", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Photography",                                  "Academic",                              "Humanities",                        "Visual Arts", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Photography",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Photoscape",                                  "IT",                              "Graphics",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Photoshop",                                  "IT",                              "Software Packages",                        "Adobe", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "PHP",                                  "IT",                              "Programming Languages",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Physical Education",                                  "Academic",                              "Applied Sciences",                        "Medicine and Health", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Physics",                                  "Academic",                              "Natural Sciences",                        "Physics", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Piano",                                  "Academic",                              "Musical Instrument",                        "General", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Piano",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Pilates",                                  "Lifestyle",                              "Body and Mind",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Pole dance",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Polish",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Polish",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Politics",                                  "Academic",                              "Social Sciences",                        "Economics", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Popping",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Portuguese",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Portuguese",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "PostgreSQL",                                  "IT",                              "Databases",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Power BI",                                  "IT",                              "Software Packages",                        "Microsoft", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Powerpoint",                                  "IT",                              "Software Packages",                        "Microsoft", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Premiere Pro",                                  "IT",                              "Software Packages",                        "Adobe", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Printmaking",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Production Arts",                                  "Academic",                              "Humanities",                        "Performing Arts", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Project",                                  "IT",                              "Software Packages",                        "Microsoft", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Psychology",                                  "Academic",                              "Social Sciences",                        "Psychology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Public Services",                                  "Academic",                              "Social Sciences",                        "Political Science", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Publisher",                                  "IT",                              "Software Packages",                        "Microsoft", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Punjabi",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Python",                                  "IT",                              "Programming Languages",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "R",                                  "IT",                              "Programming Languages",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Rail Engineering",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Reiki",                                  "Lifestyle",                              "Body and Mind",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Religious Studies",                                  "Academic",                              "Humanities",                        "Theology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Romanian",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Ruby",                                  "IT",                              "Programming Languages",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Russian",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Russian",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Sailing",                                  "Lifestyle",                              "Sport",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Salsa",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Sanskrit",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "SAP HANA",                                  "IT",                              "Databases",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Saxophone",                                  "Academic",                              "Musical Instrument",                        "Woodwind", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Saxophone",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Scuba Diving",                                  "Lifestyle",                              "Sport",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Sculture",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Serbian",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Setswana",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Sewing",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Sharepoint",                                  "IT",                              "Software Packages",                        "Microsoft", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Sign Language",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Singing",                                  "Academic",                              "Musical Instrument",                        "Other Instruments", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Sinhala",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Sketch",                                  "IT",                              "Graphics",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Slovak",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Snare Drum",                                  "Academic",                              "Musical Instrument",                        "Percussion", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Snare Drum",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Soap making",                                  "Lifestyle",                              "Art and Crafts",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Social Care",                                  "Academic",                              "Applied Sciences",                        "Medicine and Health", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Sociology",                                  "Academic",                              "Social Sciences",                        "Sociology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Software Systems Development",                                  "Academic",                              "Formal Sciences",                        "Computer Science", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Solaris",                                  "IT",                              "Operating Systems",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Spanish",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Spanish",                                  "Lifestyle",                              "Food and Drink",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Spanish",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Sports Science",                                  "Academic",                              "Applied Sciences",                        "Medicine and Health", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "SQL",                                  "IT",                              "Programming Languages",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "SQL Server",                                  "IT",                              "Databases",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "SQL Server",                                  "IT",                              "Software Packages",                        "Microsoft", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Statistics",                                  "Academic",                              "Formal Sciences",                        "Mathematics", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Sushi",                                  "Lifestyle",                              "Food and Drink",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Swahili",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Swedish",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Swift",                                  "IT",                              "Programming Languages",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Taekwondo",                                  "Lifestyle",                              "Self Defense",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Tamil",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Tango",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Tap dance",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Teradata",                                  "IT",                              "Databases",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Textiles",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Thai",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Thai",                                  "Lifestyle",                              "Food and Drink",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Thai",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Thinking Skills",                                  "Academic",                              "Social Sciences",                        "Psychology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Timpani",                                  "Academic",                              "Musical Instrument",                        "Percussion", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Timpani",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Travel and Tourism",                                  "Academic",                              "Social Sciences",                        "Economics", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Treble Recorder",                                  "Academic",                              "Musical Instrument",                        "Woodwind", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Treble Recorder",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Trombone",                                  "Academic",                              "Musical Instrument",                        "Bass", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Trombone",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Trumpet",                                  "Academic",                              "Musical Instrument",                        "Bass", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Trumpet",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Tuba",                                  "Academic",                              "Musical Instrument",                        "Bass", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Tuba",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Tuned Percussion",                                  "Academic",                              "Musical Instrument",                        "Percussion", "MUSICAL_GRADE_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Turkish",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Turkish",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Typescript",                                  "IT",                              "Programming Languages",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Ukrainian",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Urdu",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Urdu",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "VBA",                                  "IT",                              "Software Packages",                        "Microsoft", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Vegan",                                  "Lifestyle",                              "Food and Drink",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Vehicle",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Vienamese",                                  "Lifestyle",                              "Languages",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Viola",                                  "Academic",                              "Musical Instrument",                        "Bowed Strings", "MUSICAL_GRADE_INIT_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Viola",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Violin",                                  "Academic",                              "Musical Instrument",                        "Bowed Strings", "MUSICAL_GRADE_INIT_1_8" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Violin",                                  "Lifestyle",                              "Music",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Visio",                                  "IT",                              "Software Packages",                        "Microsoft", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Waltz",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Welsh",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Welsh Language",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Welsh Literature",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Wheelchair Dancing",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Windows",                                  "IT",                              "Software Packages",                        "Microsoft", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Wine",                                  "Lifestyle",                              "Food and Drink",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Wine Making",                                  "Lifestyle",                              "Food and Drink",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Woodwork",                                  "Academic",                              "Applied Sciences",                        "Engineering and Technology", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Word",                                  "IT",                              "Software Packages",                        "Microsoft", "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "World Literature",                                  "Academic",                              "Humanities",                        "Languages and Literature", "ACADEMIC" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Xara Designer Pro X",                                  "IT",                              "Graphics",                        null, "BEG_INT_ADV" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Yoga",                                  "Lifestyle",                              "Body and Mind",                        null, "HOURLY_RATE" );`)
   await db.query (`CALL spAddSubCategoryLink ( "Zumba",                                  "Lifestyle",                              "Dance",                        null, "HOURLY_RATE" );`)

  logInfo("seedSubjects: complete");
}
