const API_BASE = 'https://catalogo-products.pages.dev/api';

let products = [];
let categories = new Set();

async function fetchProducts() {
  const response = await fetch(`${API_BASE}/products?page=1&pageSize=50`);
  const data = await response.json();
  products = data.products;
  renderProductList(products);
  populateCategories(products);
}

function renderProductList(list) {
  const container = document.getElementById('productList');
  container.innerHTML = '';
  list.forEach(product => {
    const card = document.createElement('div');
    card.className = 'product-card';
    card.innerHTML = `
      <h3>${product.title}</h3>
      <p>Categoria: ${product.category}</p>
      <p>Preço: R$ ${product.prices.original.toFixed(2)}</p>
      <p>Estoque: ${product.stock || 0}</p>
    `;
    card.onclick = () => openDetails(product);
    container.appendChild(card);
  });
}

function populateCategories(products) {
  const filter = document.getElementById('categoryFilter');
  products.forEach(p => categories.add(p.category));
  categories.forEach(cat => {
    const option = document.createElement('option');
    option.value = cat;
    option.textContent = cat;
    filter.appendChild(option);
  });
}

function openDetails(product) {
  const modal = document.getElementById('productDetailsModal');
  const details = document.getElementById('productDetails');
  document.getElementById('feedbackMessage').textContent = '';
  modal.classList.remove('hidden');

  details.innerHTML = `
    <h2>${product.title}</h2>
    <p>${product.description}</p>
    <p><strong>Categoria:</strong> ${product.category}</p>
    <p><strong>Preço:</strong> R$ ${product.prices.original.toFixed(2)}</p>
    <p><strong>Estoque Atual:</strong> <span id="currentStock">${product.stock || 0}</span></p>
  `;

  document.getElementById('addStockBtn').onclick = () =>
    confirmAddStock(product);
}

function confirmAddStock(product) {
  const increment = parseInt(document.getElementById('stockIncrement').value);
  if (increment % 10 !== 0) {
    showFeedback('Acréscimo deve ser em lotes de 10 (10, 20, 30...)', 'error');
    return;
  }

  const confirmed = confirm(`Adicionar +${increment} ao estoque de "${product.title}"?`);
  if (!confirmed) return;

  updateStock(product.id, increment);
}

async function updateStock(productId, qty) {
  try {
    const response = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        buyer: {
          name: "Operador",
          email: "operador@sistema.com"
        },
        items: [{ productId, qty }]
      })
    });

    if (response.status === 201) {
      const stockElement = document.getElementById('currentStock');
      stockElement.textContent = parseInt(stockElement.textContent) + qty;
      showFeedback('Estoque atualizado com sucesso.', 'success');
    } else if (response.status === 409) {
      showFeedback('Estoque excede o limite permitido.', 'error');
    } else if (response.status === 404) {
      showFeedback('Produto não encontrado ou inativo.', 'error');
    } else {
      showFeedback('Falha ao atualizar estoque. Tente novamente.', 'error');
    }
  } catch (error) {
    showFeedback('Erro de rede ao atualizar estoque.', 'error');
  }
}

function showFeedback(msg, type) {
  const feedback = document.getElementById('feedbackMessage');
  feedback.textContent = msg;
  feedback.className = `feedback ${type}`;
}

document.getElementById('closeModal').onclick = () => {
  document.getElementById('productDetailsModal').classList.add('hidden');
};

document.getElementById('searchInput').addEventListener('input', (e) => {
  const value = e.target.value.toLowerCase();
  const filtered = products.filter(p =>
    p.title.toLowerCase().includes(value)
  );
  renderProductList(filtered);
});

document.getElementById('categoryFilter').addEventListener('change', (e) => {
  const cat = e.target.value;
  const filtered = cat
    ? products.filter(p => p.category === cat)
    : products;
  renderProductList(filtered);
});

document.getElementById('sortBy').addEventListener('change', (e) => {
  const sort = e.target.value;
  const sorted = [...products].sort((a, b) => {
    if (sort === 'price') return a.prices.original - b.prices.original;
    if (sort === 'stock') return (a.stock || 0) - (b.stock || 0);
    return 0;
  });
  renderProductList(sorted);
});

// Inicialização
fetchProducts();
