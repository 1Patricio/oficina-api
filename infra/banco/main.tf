resource "kubernetes_namespace_v1" "oficina" {
  metadata {
    name = "oficina"
  }
}

# sem caracteres especiais, porque a senha vai dentro da DATABASE_URL
resource "random_password" "postgres" {
  length  = 32
  special = false
}

resource "kubernetes_secret_v1" "postgres" {
  metadata {
    name      = "postgres"
    namespace = kubernetes_namespace_v1.oficina.metadata[0].name
  }

  data = {
    POSTGRES_DB       = "oficina"
    POSTGRES_USER     = "oficina"
    POSTGRES_PASSWORD = random_password.postgres.result
    DATABASE_URL      = "postgresql://oficina:${random_password.postgres.result}@postgres:5432/oficina"
  }
}

resource "kubernetes_service_v1" "postgres" {
  metadata {
    name      = "postgres"
    namespace = kubernetes_namespace_v1.oficina.metadata[0].name
  }

  spec {
    selector = {
      app = "postgres"
    }

    port {
      port = 5432
    }
  }
}

resource "kubernetes_stateful_set_v1" "postgres" {
  metadata {
    name      = "postgres"
    namespace = kubernetes_namespace_v1.oficina.metadata[0].name
  }

  spec {
    service_name = kubernetes_service_v1.postgres.metadata[0].name
    replicas     = 1

    selector {
      match_labels = {
        app = "postgres"
      }
    }

    template {
      metadata {
        labels = {
          app = "postgres"
        }
      }

      spec {
        container {
          name  = "postgres"
          image = "postgres:18-alpine"

          env_from {
            secret_ref {
              name = kubernetes_secret_v1.postgres.metadata[0].name
            }
          }

          port {
            container_port = 5432
          }

          # pelo endereço de rede, porque na primeira subida o banco já responde pelo socket antes de estar pronto
          readiness_probe {
            exec {
              command = ["pg_isready", "-h", "127.0.0.1", "-U", "oficina", "-d", "oficina"]
            }
            period_seconds = 5
          }

          resources {
            requests = {
              cpu    = "100m"
              memory = "256Mi"
            }
            limits = {
              memory = "512Mi"
            }
          }

          volume_mount {
            name       = "dados"
            mount_path = "/var/lib/postgresql"
          }
        }
      }
    }

    volume_claim_template {
      metadata {
        name = "dados"
      }

      spec {
        access_modes = ["ReadWriteOnce"]

        resources {
          requests = {
            storage = "1Gi"
          }
        }
      }
    }
  }
}
