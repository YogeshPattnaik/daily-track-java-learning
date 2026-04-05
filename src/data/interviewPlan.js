export const INTERVIEW_TOPICS = [
  {
    id: '01-java-core-advanced',
    file: '01-java-core-advanced.md',
    title: 'Java Core & Advanced',
    blurb: 'OOP, collections, concurrency, JVM, and language fundamentals',
    color: '#f97316',
  },
  {
    id: '02-sql-database',
    file: '02-sql-database.md',
    title: 'SQL & Database',
    blurb: 'Queries, joins, indexing, transactions, normalization',
    color: '#ea580c',
  },
  {
    id: '03-jpa-hibernate',
    file: '03-jpa-hibernate.md',
    title: 'JPA & Hibernate',
    blurb: 'Entities, relationships, caching, and persistence patterns',
    color: '#c026d3',
  },
  {
    id: '04-spring-core-mvc',
    file: '04-spring-core-mvc.md',
    title: 'Spring Core & MVC',
    blurb: 'IoC, beans, MVC, and the web layer',
    color: '#8b5cf6',
  },
  {
    id: '05-spring-boot',
    file: '05-spring-boot.md',
    title: 'Spring Boot',
    blurb: 'Auto-config, starters, Actuator, and production basics',
    color: '#7c3aed',
  },
  {
    id: '06-microservices',
    file: '06-microservices.md',
    title: 'Microservices',
    blurb: 'Service design, resilience, discovery, and boundaries',
    color: '#06b6d4',
  },
  {
    id: '07-restful-web-services',
    file: '07-restful-web-services.md',
    title: 'RESTful Web Services',
    blurb: 'HTTP, APIs, status codes, and API design',
    color: '#0891b2',
  },
  {
    id: '08-kafka',
    file: '08-kafka.md',
    title: 'Kafka',
    blurb: 'Topics, consumers, offsets, and streaming patterns',
    color: '#0d9488',
  },
  {
    id: '09-aws',
    file: '09-aws.md',
    title: 'AWS',
    blurb: 'Core services, deployment, and cloud concepts',
    color: '#f59e0b',
  },
  {
    id: '10-scenario-design',
    file: '10-scenario-design.md',
    title: 'Scenario & System Design',
    blurb: 'Backend design and troubleshooting scenarios',
    color: '#10b981',
  },
  {
    id: '11-coding-problems',
    file: '11-coding-problems.md',
    title: 'Coding Problems',
    blurb: 'Java puzzles, output prediction, and practice',
    color: '#6366f1',
  },
];

export function getTopicById(id) {
  return INTERVIEW_TOPICS.find((t) => t.id === id);
}

export function getTopicIndex(id) {
  return INTERVIEW_TOPICS.findIndex((t) => t.id === id);
}
