resource "kind_cluster" "oficina" {
  name           = "oficina-api"
  node_image     = "kindest/node:v1.37.0@sha256:a1ed56cfb0e7b93589bdf97c8cd566405a265939e3620fc4f5de89adff580ae5"
  wait_for_ready = true

  # sem o caminho, o provider grava os certificados do cluster nesta pasta
  kubeconfig_path = pathexpand("~/.kube/config")

  kind_config {
    kind        = "Cluster"
    api_version = "kind.x-k8s.io/v1alpha4"

    node {
      role = "control-plane"

      extra_port_mappings {
        container_port = 30080
        host_port      = var.porta_api
        listen_address = "127.0.0.1"
      }
    }
  }
}
