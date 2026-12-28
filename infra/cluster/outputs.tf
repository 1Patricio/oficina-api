output "contexto" {
  description = "Contexto do kubectl para acessar o cluster."
  value       = "kind-${kind_cluster.oficina.name}"
}

output "url_api" {
  description = "Endereço da API depois do deploy no cluster."
  value       = "http://localhost:${var.porta_api}"
}
